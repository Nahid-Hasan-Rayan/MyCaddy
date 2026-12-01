# Shipping log: relay and repository

Author: Nahid Hasan Rayan. Covers 27 to 29 November 2026, MyCaddy prototype.

## 1. State

| Item | Detail |
|---|---|
| Repository | github.com/Nahid-Hasan-Rayan/MyCaddy, public, `main` at `e5470e8` |
| CI | `.github/workflows/ci.yml`, Node 22, green on every run |
| Relay | https://mycaddy-relay.onrender.com, Render Free, Singapore, Node 22, live on `e5470e8` |
| Tests | 197 pass. Coverage: 93.35% statements, 85.18% branches, 97.23% functions, 95.04% lines |
| Probe against the live relay | 8 of 8 checks pass |
| Tags | `server-v0.5.0` on `2348e92`. `server-v0.5.1` still to set |

Open items are in section 9.

## 2. Environment

| Where | Node | Notes |
|---|---|---|
| Laptop (Windows 11, PowerShell 5.1, Git 2.53) | 24.14.0 | Already installed. I kept it because `npm ci`, the typecheck and the tests passed. I avoided Node 26, which nodejs.org now offers by default, because some native packages may lack prebuilt files |
| CI and Render | 22 | Render uses `NODE_VERSION=22` |

The two Node versions differ, so a difference between laptop and Render is the first thing to suspect. It mattered in section 3.

Render: runtime Node (not Docker), build `npm ci && npm run relay:build`, start `npm run relay:start`, health check `/health`, root directory empty, Free instance. Variables: `NODE_VERSION`, `RELAY_SECRET` (random, must never change, the organiser token is derived from it) and `PUBLIC_URL`. The secret is not in this file.

Three Render form defaults had to be changed: Docker to Node, the $7 instance to Free, and health check `/healthz` to `/health`. The Root Directory field stays empty.

## 3. The 1006 against 1009 bug

The test "a message over the size limit closes the socket" failed with `expected 1006 to be 1009`. Code 1009 is "message too big", 1006 is a connection that ended with no close frame.

`ws` rejects a frame over `maxPayload`, queues a 1009 close frame and emits `error`. My handler `ws.on("error", () => ws.terminate())` destroyed the socket and threw the queued frame away. On Node 22 the frame happened to leave first, on Node 24 it did not. A pass on one version was a race won, not correct behaviour.

```ts
ws.on("error", (err: Error & { code?: string }) => {
  if (err.code === "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH") server.oversize++;
  if (ws.readyState === ws.OPEN) ws.terminate();
});
```

Once `ws` starts closing, `readyState` is CLOSING, so the close frame is sent. Real transport errors still terminate the socket. Result: 193 pass and 1 fail became 194 pass, then 197 after the patch in section 6. CI on Node 22 was green with the fix.

## 4. GitHub

I created the repository empty (no README, `.gitignore` or license) so the first push had nothing to conflict with, and checked before committing:

```
git ls-files | Select-String "node_modules|\.pem|keys/"   # empty
(git ls-files).Count                                       # 115
```

First commit `5105213`, 115 files. A duplicate repository `MyCaddy-NHR` was created by mistake and is not connected to anything.

Dependabot opened 7 pull requests at once, and later #10.

| PR | Change | CI | Decision |
|---|---|---|---|
| #1 | actions/checkout 4 to 7 | pass | merge |
| #2 | actions/setup-node 4 to 7 | pass | merge |
| #3 | @vitest/coverage-v8 4 to 5 | fail | close |
| #4 | zod 3 to 4 | fail | close, shared with the app |
| #5 | typescript 5 to 7 | pass | close, major version |
| #6 | @types/node 22 to 26 | pass | close |
| #7 | vitest 4 to 5 | fail | close |
| #10 | @types/node 22.20.5 to 22.20.7 | pass | merge after the demo |

PR #6 is green but would let TypeScript accept Node 26 interfaces that do not exist on Render's Node 22, so a green tick did not mean safe. `.github/dependabot.yml` now ignores major versions and runs monthly.

## 5. Render

Deploy log, trimmed:

```
==> Using Node.js version 22.23.5 via environment variable NODE_VERSION
==> Running build command 'npm ci && npm run relay:build'...
  server/relay/dist/index.cjs  269.0kb
==> Running 'npm run relay:start'
relay listening on 10000
==> Your service is live
```

`/health` first answered `{"ok":true,"uptime":133,"lobbies":0,"connections":0,...}` with all counters at zero. The bare address `/` returns 404 on purpose: the relay serves `/health`, `/join/*` and WebSockets only. On the Free plan the service sleeps after 15 minutes, so the first request can take about a minute. The dashboard does not refresh by itself and auto-deploy sometimes misses a merge, so I trust the deploy log and `/health`, and use Manual Deploy when needed.

## 6. The probe and the oversize frame

First probe against `server-v0.5.0`: 7 pass and 1 fail, the same on a rerun. The failing check sends a 70 KB message and expects a close or an error within 300 ms.

| Test | Result |
|---|---|
| One 70 KB frame to Render, wait 8 s | sent cleanly, socket still open after 8 s, no message, no close |
| Same frame to a relay on my laptop | `close 1009` after 9 ms |
| Size sweep on Render, 2 s each | 60, 63 and 64 KB: `BAD` reply. 65 and 70 KB: no reply |

My first conclusion was that Render's proxy drops frames over 64 KB. I added an `oversize` counter to `/health` (patch `1a6d16f`, PR #9, merge `e5470e8`) so the relay itself could say whether it saw such a frame. After deploying it, the probe passed 8 of 8 and `/health` showed `"oversize":1`:

```
{"ok":true,"uptime":311,"lobbies":5,"connections":0,"rateLimited":16,"badMessages":0,
 "capped":7,"denied":1,"originDenied":1,"limitRefused":0,"floods":148,"bindTimeouts":9,"oversize":1}
```

So the proxy hypothesis was wrong: oversize frames do reach the relay and it refuses them. The counters `floods` and `bindTimeouts` come from repeated probe runs and reset on redeploy.

One question is still open. My probe prints `closed 1009` when it sees the close frame. The line it printed was `refused by the relay`, which is the wording for "the counter went up but I saw no close". The earlier 8 second test also saw no close. So through Render the client may not receive the 1009 frame. That is not a security problem, because the frame is counted and never parsed or stored, but I do not know why. I will find out with `npm run quality:oversize -- wss://mycaddy-relay.onrender.com 71680 10000`, which prints every event with its time and the counter before and after. Locally it shows `close 1009` after 3 ms.

I did not edit the probe or lower `maxPayload` to get a green tick, and I left the wrong first conclusion in this log.

## 7. The patch

I applied the patch over the first build instead of unzipping a full copy, so the fix in section 3 survived, and I read `git diff server/relay/src/server.ts` before testing. My first commit of it held 59 files instead of 12, because `npx vitest run --coverage` had just written a `coverage/` folder and `git add .` took it. Nothing secret was in it. I rewrote that commit with `git reset --soft HEAD~1` and a force push, which was safe only because no pull request or CI run existed for the branch yet, and added `coverage/` to `.gitignore`.

## 8. Endpoints and tags

`contracts/endpoints.json` holds the live relay addresses (PR #8). `proxy` stays a placeholder until the AI proxy exists. My first `server-v0.5.0` tag sat before the merge and still had the placeholders, so I deleted it and tagged the merge commit. I will not move it again: a tag is a snapshot, so tag after the merge.

```
e5470e8 (main) Merge pull request #9 from Nahid-Hasan-Rayan/p5/hardening-patch
1a6d16f Relay oversize counter, smarter probe, monthly Dependabot, ...
2348e92 (tag: server-v0.5.0) Merge pull request #8 from Nahid-Hasan-Rayan/p2/endpoints
9695430 Set relay endpoint
5105213 Track B: engine, contracts, relay, tools
```

## 9. Still to do

| Item | How |
|---|---|
| Dependabot | Merge #1 and #2. Close #3 to #7 with the comment `@dependabot ignore this major version`. Leave #10 until after the demo |
| Settle the 1009 question | Run the oversize command in section 6 and add the output here |
| Tag `server-v0.5.1` | After this file is merged: `git checkout main`, `git pull`, `git tag server-v0.5.1`, `git push origin server-v0.5.1` |
| Branch protection | Settings, Branches, rule for `main`, require a pull request and the status check named `check` (the job name in `ci.yml`) |
| Delete `MyCaddy-NHR` | Repository settings |
| Branch coverage margin | 85.18% against a gate of 85%, so one untested branch can fail CI. Add tests with the next change |
| Phone spike | `docs/PHONE-SPIKE.md` |
| Account A's app | Unzip into a separate folder, copy only `app/` and reviewed files onto a branch, tag `app-v0.7.0` |
| KLGCC West | Hand mapping of greens, tees, hole lines and bunkers (3 to 4 hours) before the pack builder is useful |
| Vercel and OpenRouter | When the AI proxy phase starts |

## 10. What went wrong and what I learned

| What happened | Cause | Lesson |
|---|---|---|
| `npm ci` failed with EUSAGE | I ran it from `C:\WINDOWS\System32` | Check the folder in the prompt before every command |
| Node 26 offered as the default download | The site changed its default | Read the version the project pins first |
| 1006 against 1009 | `terminate()` discarded the close frame | A test that passes on one Node version may be a race I won |
| First tag on the wrong commit | Tagged before the merge | Tag after the merge |
| Pasted URLs and JSON into PowerShell | The shell is not a browser | URLs and `/health` go in a browser |
| `coverage/` in a commit | Ran coverage, then `git add .` | Run `git status --short` before `git add .` |
| Wrong first conclusion about Render | I measured from the client side only | Two explanations that predict the same observation need a signal from inside the system |
| Green Dependabot PR that was unsafe | Types for Node 26 against a Node 22 host | CI green is not the same as safe |
| Dashboard showed an old commit | It does not refresh | Trust the deploy log and `/health` |

## 11. Commands

```
cd C:\dev\mycaddy
npm run typecheck
npx vitest run --coverage              # 197 pass
npm run relay:sim                      # 12, 12, 12, 12; on relay: 12; lost: 0
npm run quality:probe -- wss://mycaddy-relay.onrender.com
npm run quality:oversize -- wss://mycaddy-relay.onrender.com 71680 10000
git status --short                     # before every git add .
```

Open `/health` in a browser five minutes before any demo, and never commit anything from `keys/` or a `.pem` file.
