<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/mycaddy-logo-dark.svg">
    <img src="docs/brand/mycaddy-logo-light.svg" alt="MyCaddy" width="340">
  </picture>
</p>

<p align="center"><b>A golf caddy you can talk to, a digital twin of your swing to practise with, and numbers that admit how sure they are.<br>On your phone, without a network, inside the Rules of Golf.</b></p>

<p align="center">
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Tests" src="https://img.shields.io/badge/tests-926%20passing-0a5a45">
  <img alt="Mutation score" src="https://img.shields.io/badge/mutation-207%2F207-0a5a45">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-0a5a45">
  <img alt="Expo SDK 57" src="https://img.shields.io/badge/Expo%20SDK-57-0a5a45">
  <img alt="Offline first" src="https://img.shields.io/badge/offline-first-ff5a4a">
</p>

<p align="center">
  <a href="https://nahid-hasan-rayan.github.io/MyCaddy/try.html"><b>▶ Try it in your browser</b></a> ·
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases"><b>Android app</b></a> ·
  <a href="https://nahid-hasan-rayan.github.io/MyCaddy/"><b>Live simulations</b></a> ·
  <a href="#the-system-in-one-picture">Architecture</a> ·
  <a href="#how-each-part-works">How it works</a> ·
  <a href="#the-digital-twin">Digital twin</a> ·
  <a href="#evidence">Evidence</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#limits-and-open-questions">Limits</a>
</p>

<p align="center"><img src="docs/media/swing.gif" width="460" alt="A golfer's swing at tour tempo, slowed down"></p>

<table align="center">
  <tr>
    <td align="center"><img src="docs/media/app-hole.png" width="200" alt="Hole screen with distance, margin and the caddy's call"><br><sub><b>Play</b><br>distance, margin, one clear call</sub></td>
    <td align="center"><img src="docs/media/app-voice.png" width="200" alt="The conversation with the caddy, in English and Malay"><br><sub><b>Talk</b><br>English and Malay, one voice, all of it kept</sub></td>
    <td align="center"><img src="docs/media/app-rehearse.png" width="200" alt="A tee shot rehearsed on the real map of hole 1"><br><sub><b>Rehearse</b><br>the real hole, before you play</sub></td>
    <td align="center"><img src="docs/media/shot-lab.gif" width="200" alt="A slice flown in the Shot Lab"><br><sub><b>Shot Lab</b><br>any swing, flown</sub></td>
    <td align="center"><img src="docs/media/app-rest.png" width="200" alt="A black screen with one large distance"><br><sub><b>Rest</b><br>one number, a cool phone</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/app-start.png" width="200" alt="The first screen with the course map and the expected score"><br><sub><b>Start</b><br>course, expected score, weather</sub></td>
    <td align="center"><img src="docs/media/app-guide.png" width="200" alt="Demo mode, walking to the green"><br><sub><b>Demo mode</b><br>sixteen scenes, one arrow</sub></td>
    <td align="center"><img src="docs/media/app-weather.png" width="200" alt="A storm in the forecast, with the warning being spoken"><br><sub><b>Weather</b><br>a warning before it arrives</sub></td>
    <td align="center"><img src="docs/media/app-group.png" width="200" alt="The lobby with groups looking for a player"><br><sub><b>Lobby</b><br>find a group, or open one</sub></td>
    <td align="center"><img src="docs/media/app-competition.png" width="200" alt="Advice declined in Competition"><br><sub><b>Rules</b><br>no advice in Competition</sub></td>
  </tr>
</table>
<p align="center"><sub>Browser preview with simulated positions, players and weather. The app itself runs on a Samsung Galaxy M62 (Android 13).</sub></p>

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

**On the phone, in a classroom.** Install the APK from [Releases](https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases), then tap **Demo mode → Start the demo** on the first screen, and use the arrow. Sixteen scenes show the whole app, anywhere, without a course or a signal.

<p align="center"><img src="docs/media/anim-demo-walk.svg" width="720" alt="Animated: steps across a classroom move the golfer along hole 1"></p>

**In the browser, no phone needed.** [Open the app](https://nahid-hasan-rayan.github.io/MyCaddy/try.html), then **Demo mode → Let it run by itself**: all sixteen scenes in about three minutes.

<p align="center"><img src="docs/media/demo.gif" alt="The demo running by itself: distances, the caddy's call, weather, the Shot Lab, the lobby and the leaders" width="260"> &nbsp; <img src="docs/media/app-swing.png" alt="How to hit the driver, with the golfer swinging" width="260"></p>

**The maths.** The [interactive explainer](https://nahid-hasan-rayan.github.io/MyCaddy/) runs eight simulations on the **same engine code** as the app, bundled from `engine/src`. CI fails if the bundle falls behind the source.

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

## The digital twin

The twin is a model of one golfer: how far and how wide each club goes, how the club must have arrived to leave that pattern, and what every shot costs on a real hole.

```mermaid
flowchart LR
  LOG["logged shots"] --> BAG["club twin<br/>clubs teach each other,<br/>old shots fade"]
  BAG --> INV["how the club arrives<br/>speed, face, spread"]
  INV --> FLY["ball flight<br/>gravity, drag, spin, wind"]
  FLY --> LAB["Shot Lab<br/>see it, bend it, read it"]
  FLY --> HOLE["Rehearse<br/>real map, expected strokes"]
  HOLE --> WAYS["ways to play it<br/>and what each shot cost"]
  WAYS --> G([Golfer]) --> LOG
```

**The flight.** Drag and lift depend on the spin ratio $S = \omega r / v$, in the form measured in wind tunnels by Smits and Smith (1994):

$$
C_D = 0.224 + 0.312\,S, \qquad C_L = 0.482\,S^{0.398}
$$

The four numbers were fitted to the 12 PGA Tour club averages published by Trackman, and to nothing else. Then they were tested on data the fit never used:

| Test | Result |
|---|---|
| Carry of 11 LPGA Tour clubs | 1.6% off on average, 7 m at worst |
| Curve for a face open or closed to the path, 8 published examples | 0.8 yards off on average, 3.3 at worst |
| Landing angle, the same 11 clubs | 3.9 degrees too flat on average |

Other forms of the model were compared on the same tables, so the LPGA test is not completely blind. Off-centre strikes, lies, bounce and roll are rough rules, and the app says so.

**The advice.** Each club and aim is judged by the strokes it should take to finish the hole. In simulated rounds of the 18 real holes, with bad strikes, blocked shots and penalties:

| Handicap | Always at the flag | First suggestion | Saved |
|---|---|---|---|
| 5 | 79.8 | 77.1 | 2.7 |
| 18 | 88.6 | 86.3 | 2.3 |
| 28 | 97.3 | 94.6 | 2.7 |

40 rounds each. A later run of 200 rounds each added the strongest simple rule, the nearest club down the middle of the hole, and the suggestion did not beat it. These are simulated golfers. No real golfer has tested it yet.

**It learns with use.** The distance of every club is checked against each logged shot, clubs inform each other, and shots lose half their weight in 180 days. The app shows how far off its guesses were at first and are now. In the "Read it" quiz, Thompson sampling over a fading memory chooses what to ask next.

During a round the lab and the rehearsal are locked, because Rule 4.3a allows no shot simulation then. How all of this was measured: [docs/evidence/twin.md](docs/evidence/twin.md).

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

Never used in any mode: elevation, slope, "plays like" distances, measured wind, heart rate or any body data. The readings of Rule 4.3a and Model Local Rule G-5 are my own and are awaiting confirmation by a referee.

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

Bands: low below 10%, tight 10 to 30%, high above 30% (proposals). The app also runs a two-dimensional version over the real hazard polygon. Before a round, **Improve → Rehearse** plays the hole with the golfer's own twin. The engine refuses to simulate during a round, as Rule 4.3a requires.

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

Say **"Hey Mango"** on any screen. It answers in one calm voice, shows every line as text, stops when you say "stop", and goes on listening. English and Malay, switched by asking.

```mermaid
flowchart LR
  MIC["one microphone"] --> ECHO["echo canceller<br/>takes out the caddy's own voice,<br/>because the app knows what it is playing"]
  ECHO --> WAKE["name and stop detector<br/>trained for this app"]
  ECHO --> SKY["thunder and siren<br/>listener, in a round"]
  WAKE -->|called| ASR["speech to text,<br/>on the phone"]
  ASR --> D["dialog<br/>one request per turn"]
  D --> H["the screen that owns it"] --> G["rules gate and<br/>number guard"] --> S["one voice + text"]
  S -.->|the sound being played| ECHO
```

| Problem | What was built | Measured |
|---|---|---|
| It has to hear its name | A small network on top of a speech embedding, trained on about a thousand computer-made voices, with an optional lesson from the golfer | [docs/evidence](docs/evidence) |
| It has to hear "stop" while it talks | A frequency-domain Kalman filter removes the known sound, then the detector listens to the rest | Simulated: 55 to 83% on the first try, 23 to 53% before |
| Its voice must never change | 7,500 recorded pieces in two languages, joined on the phone. What was never recorded stays on the screen | Every fixed answer is checked by a test |
| A doubtful score must not be stored | A clear score is stored and said back. A doubtful one, and every score in Competition, waits for a yes | Turn-by-turn dialog tests |
| Emergencies come first | "Call triple nine", "I don't feel good", thunder and sirens are answered before anything else | Sentences exactly as a real phone wrote them |

- **The whole app by voice:** distances, club, hazards, why; scorecard, bag, practice, settings; next hole, pin position, log a shot; modes, language, speed.
- **Ask it about golf.** The Rules, scoring, clubs, the swing, playing the course, the majors: more than 300 written answers, all said without the internet. Advice among them stays silent in Competition.
- **It can present itself.** "Introduce yourself", "explain the app", "what makes it different" and "why should I trust you" tell the story in parts, and "tell me more" goes on. It also says what is not proven yet.
- **Reminders, timers and alarms.** "Remind me in 30 minutes about this", "set a timer for 10 minutes", "remind me on hole 5 to drink water". Said aloud in the app, and shown as a notification when it is closed.
- **Follow-ups keep context:** "what club?", then "and the 3 wood?". "End the round" asks first.
- **It remembers.** The conversation, notes, facts and words you teach it are kept, encrypted, until you delete them. Health details and passwords are not kept.
- **Speech never leaves the phone.** Malay needs the phone's offline Malay pack. Without it the caddy still understands English, and answers in Malay.

What changed in every version is in [CHANGELOG.md](CHANGELOG.md).

### 7a. A phone that stays cool

Four hours in the sun is hard on a phone. After 45 seconds without a touch the screen goes black, with one number on it, and the caddy goes on listening. On this kind of screen black pixels are switched off. Nothing on the screen moves while the caddy only waits. When Android reports that the phone is warm, movement stops and the listening for thunder takes fewer looks. How much this saves on a real round has not been measured yet.

### 7b. Voice ID: who said that?

Optional. Each golfer agrees for their own voice, then reads five short sentences: **normal, fast, slow, loud, and one in their own words**. After that, "I got a five" goes to whoever said it, and is read back first when it is not you. A name said aloud always beats the voice match, and a match under 60% is not used.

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

### 9. Demo mode

**Open it from the first screen, and press the arrow, or let it run by itself.** Sixteen scenes in six parts, each set up by itself. The bar is one line. A tap on it opens the notes for the presenter: what to say to the room, what to ask, and a button that asks it when the room is too loud. "Next", "back", "scene five", "pause", "play the demo by itself" and "end the demo" work by voice, also while the caddy talks.

- **It cannot spoil anything.** The golfer's settings, round and history are put away first and come back at the end, also when the app was closed in the middle.
- **It needs no course, no signal and no second phone.** The position, the golfer, the forecast and the other players are simulated, and the bar says so on every scene. The group server is a small one inside the phone that speaks the real protocol, so the lobby and the card are the real screens.
- **Everything else is the normal app.** Distances, margin, hazards, advice, the ball flight and the rules gate are the same code as on the course.
- **A demo round never counts,** and a round becomes a demo round for good once the position is simulated. Only then does the simulator stay open, because Rule 4.3a closes it in a real round.

To walk it yourself, switch on the **demo walk** instead: with $L$ the hole length and $S$ the space available (12 m for a classroom), each real metre becomes $L/S$ metres on the hole. Movement comes from the step counter, GPS on a field, or buttons, and the compass steers.

### 10. A position that keeps up, and a sky that is read

**A walking golfer was shown up to forty metres behind.** Fixes were averaged for a minute, and a walk moves only a metre or two between fixes, which looked like standing still. Now two positions in a row away from the average start it again. On simulated walks at 1.4 m/s the lag fell from 38 m to under 4 m.

**The precise position button** on the map, or "refresh the GPS", throws the old readings away and collects fresh ones, and shows how close they are. A phone that stops giving positions is noticed after 13 seconds and asked again by itself.

**The forecast** for the course is switched on with one tap. It warns once of a storm, of rain within three hours and of strong wind, and sets the pace of the water reminders. Only the course's place is sent. Sources: Open-Meteo.

---

## Evidence

| Claim | Method | Result | Where |
|---|---|---|---|
| Logic is correct | 926 automated tests, tagged with requirement IDs | all pass | `npm test`, `vitest.app.config.ts` |
| A conversation never stores a doubtful score, or replaces one, without a yes | turn-by-turn dialog tests, including several golfers and voice matches | all pass | `app/test/dialog.test.ts`, `app/test/golfAsk.test.ts` |
| Voice features are computed correctly | MFCCs against `python_speech_features` | within 0.05 | `app/test/voiceprint.test.ts` |
| Voice ID tells golfers apart | synthetic voices, 4 speakers, 4 styles, clean and noisy | 26 of 32 right, 3 wrong, 3 unsure | `app/test/voiceprint.test.ts` |
| No voice recording is kept | every enrolment and identification clip deleted after measuring | 0 left | `app/test/voiceId.test.ts` |
| Compass walk turns with the golfer | turning right moves you off the line, turning round walks you back | all pass | `app/test/fieldWalk.test.ts` |
| Tests catch real mistakes | 207 planted bugs (mutation testing), 136 of them in app code | 207 caught; before tests were written for them, some were not, and the page says which | `npm run quality:mutate`, `docs/evidence/planted-bugs.md` |
| The ball flies like a real one | 11 published tour averages and 8 curve examples not used in the fit | carry 1.6% off, curve 0.8 yards off | `engine/test/flight.test.ts`, `docs/evidence/twin.md` |
| The suggestions lower the score | 40 simulated rounds of 18 real holes for each of 3 handicaps | 2.3 to 2.7 strokes lower than aiming at the flag. In a longer run, no better than sensibly aiming down the middle | `tools/evidence/rehearse-eval.ts` |
| Listening costs little in a quiet place | the phone's own code on a computer, 40 s of quiet | 100 ms of work, 4,820 before; same words written down | `docs/evidence/BATTERY.md` |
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
| Someone else's voice | voice ID needs each golfer's own agreement, matches under 60% are ignored, and a score for anyone but the phone owner is read back |

Permissions: fine location while in use (also used for the compass in the demo walk), microphone only while a conversation is open or hands-free is switched on, with the app on screen, activity recognition for the demo step counter, and notifications with exact alarms for reminders only. Background location and contacts are blocked in the manifest.

---

## Run it

Requires Node 22.

```bash
npm ci                                        # engine, contracts, relay, tools
npm run typecheck
npm test                                      # 344 engine, relay, contract and tool tests
npx vitest run --config vitest.app.config.ts  # 582 app tests, including the live relay e2e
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
| `engine/` | Pure TypeScript: rules matrix, GPS error budget, hazards, twin, learner, load, number guard, ball flight, swing twin, tutor |
| `contracts/` | zod schemas and fixtures for relay, proxy, course pack and export, with `VERSION` |
| `server/relay/` | WebSocket lobby relay |
| `server/ai-proxy/` | Optional wording proxy, off by default |
| `packs/` | Bukit Jalil course pack |
| `tools/voice/`, `tools/wake/`, `tools/swing/` | How the voice was recorded, the name detector trained, and the golfer drawn |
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
- **The Rules readings are my own.** Rule 4.3a and Local Rule G-5 readings need a referee or the Malaysian Golf Association.
- **One phone model.** Tested on a Galaxy M62 with Android 13. iPhone is a design target only.
- **Simulated learning results.** The twin, learner and drift figures come from simulated golfers with stated assumptions.
- **Course data.** The map and the scorecard differ on holes 1, 14 and 17. Hazards were traced from imagery.
- **Malay wording** has not yet had a native speaker's review.
- **Thunder and sirens were tested on recordings, not on a course.** 40 of 40 thunder clips and 38 of 40 sirens were heard, with 4 wrong calls in 6.6 hours of other sounds (`docs/evidence/sky.md`). A hand-held air horn may be missed. It is a second pair of ears, not a storm detector.
- **Voice ID is tested on synthetic voices only.** Telling apart two similar voices, and spotting a stranger, are the weak points; the read-back is the safety net. Real accuracy needs consented recordings from golfers.
- **The twin is simulated evidence.** The flight matches published averages, but the off-centre, lie, bounce and mishit rules are proposals, and no launch monitor has been used.
- **Hands-free listening** uses more battery, and some Android phones play a short tone each time listening restarts.

---

## Credits

| | |
|---|---|
| **Designed and developed by** | Nahid Hasan Rayan |
| **Project supervisor** | Prof. Dr. Hamido Fujita |
| **University** | Malaysia-Japan International Institute of Technology (MJIIT), Universiti Teknologi Malaysia, Kuala Lumpur |
| **Course** | SCSE2123 Software Requirements Engineering |
| **Industry stakeholder** | BSCT Technologies |
| **Course map** | © OpenStreetMap contributors (ODbL), with hazards traced by BSCT |

Not certified for competition use.

## Copyright

**Copyright © 2026 Nahid Hasan Rayan. All rights reserved.**

MyCaddy, its source code, design, text, artwork, logo, voice recordings and documentation belong to Nahid Hasan Rayan. The repository can be read for assessment and review only. That is not a licence.

**Without written permission, nobody may copy, change, publish, share, sell, rent or use any part of it, in any product, service, course or project, paid or unpaid.** Submitting it or work based on it as your own is not allowed either.

For permission or details: **[nhrayan@gmail.com](mailto:nhrayan@gmail.com)**

The full terms are in [LICENSE](LICENSE). Parts made by others keep their own licences and are listed in [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).
