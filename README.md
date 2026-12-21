<p align="center">
  <img src="docs/brand/mycaddy-logo-light.svg" alt="MyCaddy" width="340">
</p>

<p align="center"><b>A personal golf caddy for Android that shows its margin of error, follows the Rules of Golf by construction, and works without a network.</b></p>

<p align="center">
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Tests" src="https://img.shields.io/badge/tests-372%20passing-0a5a45">
  <img alt="Mutation score" src="https://img.shields.io/badge/mutation-54%2F54-0a5a45">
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

Phone GPS errors stay correlated for about 5 s, so ten fixes one second apart are worth far fewer than ten independent readings. With $r_{68}$ the 68% radius the phone reports, $n$ fixes and interval $\Delta t$:

$$
n_\text{eff} = \min\!\left(4,\; 1 + \frac{(n-1)\,\Delta t}{5\,\text{s}}\right), \qquad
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

### 7. The voice caddy

Hold the microphone and say "how far", "what club", "hazards", "lay up", "why", "next hole" or "quiet", in English or Malay. Speech is recognised **on the phone only**. If no offline speech pack is installed, the app refuses rather than sending audio online, and typing always works. A spoken score such as "Ayham four" is **always read back** before it is saved, and easily misheard Malay numbers are marked unsure. Requests win over scores, so "what club for 7 iron" is never saved as a 7.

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

The demo walk maps a real walk onto the real hole. With $L$ the hole length and $S$ the space available (12 m for a classroom), each real metre becomes $L/S$ metres on the hole. Movement can come from the **step counter** (works indoors), **GPS** on a field (the first few metres set the direction, and sideways movement moves off the line), or **buttons**. Everything after that, including distances, margin, hazards, advice and the rules gate, is the normal engine. The **Classroom demo guide** walks through 15 scenes, each set up with one tap.

---

## Evidence

| Claim | Method | Result | Where |
|---|---|---|---|
| Logic is correct | 372 automated tests, tagged with requirement IDs | all pass | `npm test`, `vitest.app.config.ts` |
| Tests catch real mistakes | 54 planted bugs (mutation testing) | 54 caught | `npm run quality:mutate` |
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

Permissions: fine location while in use, microphone only while the button is held, activity recognition for the demo step counter. Background location and contacts are blocked in the manifest.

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

---

## Credits

Built by **Nahid Hasan Rayan** at UTM Kuala Lumpur (MJIIT) for SCSE2123 Software Requirements Engineering, with BSCT Technologies as the stakeholder. Course map © OpenStreetMap contributors (ODbL), with hazards traced by BSCT. Not certified for competition use.
