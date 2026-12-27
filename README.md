<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/mycaddy-logo-dark.svg">
    <img src="docs/brand/mycaddy-logo-light.svg" alt="MyCaddy" width="320">
  </picture>
</p>

<h3 align="center">A golf caddy you can talk to. It works offline, keeps to the Rules of Golf,<br>and says how sure it is.</h3>

<p align="center">
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Nahid-Hasan-Rayan/MyCaddy/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Nahid-Hasan-Rayan/MyCaddy?color=0a5a45&label=release"></a>
  <a href="docs/EVIDENCE.md"><img alt="Tests" src="https://img.shields.io/badge/tests-898%20passing-0a5a45"></a>
  <img alt="Android" src="https://img.shields.io/badge/Android-13%2B-0a5a45">
  <a href="LICENSE"><img alt="All rights reserved" src="https://img.shields.io/badge/copyright-all%20rights%20reserved-0b1f19"></a>
</p>

<p align="center">
  <a href="https://nahid-hasan-rayan.github.io/MyCaddy/try.html"><b>▶ Try the app in your browser</b></a> &nbsp;·&nbsp;
  <a href="https://nahid-hasan-rayan.github.io/MyCaddy/">Live simulations</a> &nbsp;·&nbsp;
  <a href="https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases">Download for Android</a> &nbsp;·&nbsp;
  <a href="docs/ENGINEERING.md">How it works</a>
</p>

<p align="center"><img src="docs/media/hero.png" alt="Three screens: the distance to the pin with the caddy's call, the Shot Lab, and a hole being rehearsed" width="900"></p>

## What it does

<table>
  <tr>
    <td width="33%" valign="top"><b>Honest distances</b><br>"338 m, give or take 8." The margin comes from the GPS, the map and the pin. Off the hole, it shows no number at all.</td>
    <td width="33%" valign="top"><b>One clear call</b><br>It tries every club and aim on the real map with <i>your</i> spread, names one, and tells you why.</td>
    <td width="33%" valign="top"><b>Talk, do not tap</b><br>"Hey Mango, what club?" Scores, pages, clubs and questions, in English and Malay. Speech stays on the phone.</td>
  </tr>
  <tr>
    <td valign="top"><b>A twin of your swing</b><br>Bend a shot in the Shot Lab, or rehearse a real hole before you play it.</td>
    <td valign="top"><b>Eyes on the sky</b><br>It warns of storms, rain and heat, and listens for thunder and the club's siren.</td>
    <td valign="top"><b>Rounds together</b><br>Find a group or open one. Scores reach every phone, and none are lost when a phone drops out.</td>
  </tr>
</table>

<p align="center"><img src="docs/media/demo.gif" alt="The demo running by itself: distances, the caddy's call, weather, the Shot Lab, the lobby and the leaders" width="300"></p>
<p align="center"><sub>The demo, running by itself. Browser preview with a simulated position, players and weather.</sub></p>

## Three promises, and what keeps them

| Promise | What the golfer sees | What enforces it |
|---|---|---|
| **Honest** | A margin on every distance, and a **Why?** that names each source | An error budget. A guard that blocks any number not found in the facts |
| **Legal** | No advice in Competition, quoting Rule 4.3a | One gate for every message. A message type without a rule does not compile |
| **Private** | No account. In a solo round nothing leaves the phone, unless you turn an online feature on | An encrypted store, no cloud backup, one network adapter |

## Try it

| Where | How | Time |
|---|---|---|
| **Browser** | [Open the app](https://nahid-hasan-rayan.github.io/MyCaddy/try.html), then **Demo mode**, **Let it run by itself** | 3 minutes |
| **Android** | Install the APK from [Releases](https://github.com/Nahid-Hasan-Rayan/MyCaddy/releases), then **Demo mode**. Say "next", "back" and "end the demo" | 5 minutes |
| **The maths** | [Eight simulations](https://nahid-hasan-rayan.github.io/MyCaddy/) on the same engine code as the app | as long as you like |

<details>
<summary><b>More screens</b></summary>
<br>
<table align="center">
  <tr>
    <td align="center"><img src="docs/media/app-start.png" width="200" alt="The first screen"><br><sub>Start</sub></td>
    <td align="center"><img src="docs/media/app-water.png" width="200" alt="Water on hole 2"><br><sub>Hazards</sub></td>
    <td align="center"><img src="docs/media/app-weather.png" width="200" alt="A storm warning"><br><sub>Weather</sub></td>
    <td align="center"><img src="docs/media/app-bag.png" width="200" alt="Every club with its spread"><br><sub>The bag</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/app-group.png" width="200" alt="Groups looking for players"><br><sub>Lobby</sub></td>
    <td align="center"><img src="docs/media/app-leaders.png" width="200" alt="The leaderboard"><br><sub>Leaders</sub></td>
    <td align="center"><img src="docs/media/app-competition.png" width="200" alt="Advice declined in Competition"><br><sub>Competition</sub></td>
    <td align="center"><img src="docs/media/app-guide.png" width="200" alt="The scenes of the demo"><br><sub>Demo mode</sub></td>
  </tr>
</table>
</details>

## How it is built

```mermaid
flowchart LR
  G([Golfer]) <--> APP
  subgraph PHONE["Android phone, works offline"]
    APP["app<br/>screens and state"] --> ENG["engine<br/>rules, distances, hazards,<br/>twin, ball flight"]
    APP --> DEV["GPS, steps, microphone,<br/>one recorded voice"]
    APP --> DB[("encrypted store")]
  end
  APP -. "group rounds, opt-in" .-> RELAY["relay<br/>memory only"]
  APP -. "forecast and look-ups, opt-in" .-> NET["public services"]
```

- **The engine is pure TypeScript.** It imports nothing from React Native, so the same code runs in the app, the tests, the relay and the browser.
- **Rules are data.** Every message type has a row in one matrix, and the compiler checks that none is missing.
- **Adapters are swapped in one file.** GPS, voice and network each have a real and a simulated version, which is why the demo is the real app.
- **Everything from outside is checked** with zod before it is used.

**Stack:** Expo SDK 57, React Native, TypeScript (strict), Kotlin for the microphone, SQLCipher, Node 22 and WebSocket, zod, vitest, GitHub Actions.

<details>
<summary><b>What is in each folder</b></summary>

| Folder | What it holds |
|---|---|
| `app/` | The phone app: screens, state, dialogue, adapters |
| `engine/` | Rules matrix, GPS error budget, hazards, club twin, learner, ball flight |
| `contracts/` | The shapes of messages shared by app and servers |
| `server/` | The group relay, and an optional wording proxy that is off by default |
| `packs/` | The Bukit Jalil course |
| `tools/` | Voice, wake word, course and signing tools, fuzzing, mutation tests, evidence scripts |
| `docs/` | How it works, evidence, decisions, security, and the website |

</details>

## Evidence

| Claim | How it was checked | Result |
|---|---|---|
| The logic is correct | Automated tests, each with a requirement ID | **898 of 898** pass |
| The tests notice mistakes | Planted bugs | **207 of 207** caught |
| Nothing leaks past the Rules | Every message in every mode | **0** leaks |
| No number is invented | 500 fuzzed sentences | **0** got through |
| No score is lost in a group | A dropped phone and a relay restart, simulated | **0** lost |
| The ball flies like a real one | 11 published tour averages not used in the fit | **1.6%** off in carry |
| **Distances on a real course** | 15 or more taped points | **not measured yet** |

Simulated results are always called simulated, and no result from real golfers is claimed. The full list, with the limits, is in [docs/EVIDENCE.md](docs/EVIDENCE.md).

**Known limits.** Tested on one phone, a Galaxy M62. iPhone is a design target only. The readings of the Rules are the project's own and need a referee. The Malay needs a native speaker's review. It is not certified for competition.

## Run it

Needs Node 22.

```bash
npm ci
npm run typecheck && npm test                 # 344 engine, relay, contract and tool tests
cd app && npm ci && cd ..
npx vitest run --config vitest.app.config.ts  # 554 app tests
cd app && npx expo start --web                # the app in the browser
```

Pushing a `v*` tag builds the APK and attaches it to a release.

## Read more

| | |
|---|---|
| [How it works](docs/ENGINEERING.md) | Each part, with the maths |
| [Evidence and limits](docs/EVIDENCE.md) | What was measured, and what was not |
| [Security](docs/SECURITY.md) | Threats, controls, and how to report a problem |
| [Decisions](docs/DECISIONS.md) | Why it is built this way |
| [Traceability](docs/TRACE.md) | From requirement to test |
| [Changelog](CHANGELOG.md) | Every version |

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
