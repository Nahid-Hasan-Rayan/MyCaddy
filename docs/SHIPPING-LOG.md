# Shipping log: relay and repository

Author: Nahid Hasan Rayan. Written 27 November 2026 for the MyCaddy prototype.

## 1. Where things stand

The repository is public, CI is green, the relay is live on Render and the build is tagged `server-v0.5.0`. All 194 tests passed on my laptop and in CI at that tag. The live relay passes 7 of the 8 probe checks. The eighth check (a 70 KB message) shows no reaction on Render. I measured it (section 7) and think a limit in Render's proxy drops the frame before it reaches the relay. I have not proved that yet, section 7.4 says how I will.

| Item | Detail |
|---|---|
| Repository | github.com/Nahid-Hasan-Rayan/MyCaddy, public, 115 files in the first commit |
| CI | `.github/workflows/ci.yml`, Node 22, green on the first push |
| Relay | https://mycaddy-relay.onrender.com, Render Free plan, Singapore |
| Tag | `server-v0.5.0` on the merge commit `2348e92` |
| Tests | 194 passed, 23 files |

## 2. Environment

| Where | Node | Notes |
|---|---|---|
| Laptop (Windows 11, PowerShell) | 24.14.0 | Already installed. I kept it because `npm ci`, the typecheck and all tests passed. I avoided Node 26 because some native packages may lack prebuilt files |
| CI and Render | 22 | Render uses `NODE_VERSION=22` |

Because the laptop and Render use different Node versions, a difference between them is the first thing to suspect when something fails.

Render settings: runtime Node (not Docker), build `npm ci && npm run relay:build`, start `npm run relay:start`, health check `/health`, root directory empty, Free instance. Environment variables: `NODE_VERSION`, `RELAY_SECRET` (random, must never change) and `PUBLIC_URL`. The secret is not in this file.

## 3. Local build

```
npm ci
npm run typecheck
npm test
npm run relay:sim
```

The first `npm test` gave 1 failed and 193 passed (section 4). After the fix: 194 passed. `relay:sim` printed `events per phone: 12, 12, 12, 12; on relay: 12; lost: 0`.

`npm ci` also prints one high severity advisory. It is for zod 3, which the relay uses at run time, not a dev tool. I did not run `npm audit fix --force`, because it would move zod to version 4 and change the contracts that the app also uses. The reason and the limits I rely on instead (64 KB message cap, array limits checked before the schema runs) are in ADR-15.

## 4. The 1006 against 1009 bug

Test: `server/relay/test/security.test.ts`, "a message over the size limit closes the socket". It failed with `expected 1006 to be 1009`. Close code 1009 means "message too big", 1006 means the connection ended with no close frame.

Cause: `ws` rejects a frame over `maxPayload`, queues a 1009 close frame and then emits an `error` event. My handler was `ws.on("error", () => ws.terminate())`. `terminate()` destroys the socket at once and throws away the queued close frame, so the client sees 1006. On Node 22 the frame happened to be sent first, on Node 24 it was not. The bug existed on both.

Fix (`server/relay/src/server.ts`): only terminate while the socket is still open.

```ts
ws.on("error", (err: Error & { code?: string }) => {
  if (err.code === "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH") server.oversize++;
  if (ws.readyState === ws.OPEN) ws.terminate();
});
```

After `ws` starts closing, `readyState` is CLOSING, so the close frame is sent. Real transport errors still terminate the socket. The `oversize` counter is new and shows in `/health`.

| Check | Before | After |
|---|---|---|
| security test file | 13 pass, 1 fail | all pass |
| `npm test` | 193 pass, 1 fail | 194 pass |
| CI on Node 22 | not run | green |

## 5. GitHub

Created the repository empty (no README, `.gitignore` or license, so the first push has no conflict). Before committing I checked that nothing secret was staged:

```
git ls-files | Select-String "node_modules|\.pem|keys/"   # empty
(git ls-files).Count                                       # 115
```

A second repository, `MyCaddy-NHR`, was created by mistake. Only `MyCaddy` is used and connected to Render. I will delete the other one.

### Dependabot

Seven pull requests appeared after the first push. None are merged.

| PR | Change | CI | Decision |
|---|---|---|---|
| #1 | actions/checkout 4 to 7 | pass | merge when I choose |
| #2 | actions/setup-node 4 to 7 | pass | merge when I choose |
| #3 | @vitest/coverage-v8 4 to 5 | fail | close |
| #4 | zod 3 to 4 | fail | close, shared with the app |
| #5 | typescript 5 to 7 | pass | close, major version |
| #6 | @types/node 22 to 26 | pass | close, passes CI but describes Node 26 and I deploy on Node 22 |
| #7 | vitest 4 to 5 | fail | close |

`.github/dependabot.yml` now ignores major versions and runs monthly, so these do not come back every week.

## 6. Render

Three form defaults had to be changed: language Docker to Node, instance type to Free, and health check path `/healthz` to `/health` (the relay only serves `/health`). The guide's default yarn commands were replaced with the npm ones above. The Root Directory field stays empty.

Deploy log, trimmed:

```
==> Using Node.js version 22.23.5 via environment variable NODE_VERSION
==> Running build command 'npm ci && npm run relay:build'...
  server/relay/dist/index.cjs  269.0kb
==> Build successful
==> Running 'npm run relay:start'
relay listening on 10000
==> Your service is live
```

`/health` answered `{"ok":true,"uptime":133,"lobbies":0,"connections":0,...}` with every counter at zero. The bare address `/` gives 404 on purpose: the relay serves only `/health`, `/join/*` and WebSockets. On the Free plan the service sleeps after 15 minutes, so the first request can take about a minute.

## 7. Probe against the live relay

```
pass  bad json and unknown messages get BAD  (errors: BAD,BAD)
pass  a lobby can be created
pass  no device id guess is approved without the organiser
pass  resume with a wrong token is refused  (got: error)
FAIL  a 70 KB message is refused or the socket is closed
pass  a burst of 300 messages is limited  (closed)
pass  repeated lobby creation is limited  (errors: RATE)
pass  a browser origin that is not listed is refused
```

### 7.1 What I measured

| Test | Result |
|---|---|
| One 70 KB frame to Render, wait 8 s | sent cleanly, socket still open after 8 s, no message, no close |
| The same frame to a relay on my laptop (same commit) | `close 1009` after 9 ms |
| Size sweep against Render, 2 s each | 60, 63 and 64 KB: `BAD` reply. 65 and 70 KB: no reply |

The limit sits exactly at 64 KB, which is also my `maxPayload`.

### 7.2 What I conclude, and what I do not

My relay is correct, because the local run closes with 1009. On Render, frames above 64 KB get no reaction. That fits a limit in Render's proxy, but two other explanations are possible, so this is likely, not proven. Either way nothing oversize is parsed or stored, and the connection stays usable.

### 7.3 What I did not do

I did not edit the probe or lower `maxPayload` just to turn the check green.

### 7.4 How I will settle it

The relay now counts oversize frames in `/health` (`oversize`). After deploying this version I run the probe again. If the 70 KB frame was dropped before the relay, `oversize` stays unchanged and the probe says so ("never reached the relay"). If the relay refused it, `oversize` goes up. The probe has three outcomes now: refused, dropped before the relay, or no reaction (a real failure).

## 8. Endpoints and tag

`contracts/endpoints.json` now has the live addresses for `relay` and `relayHealth`. `proxy` stays a placeholder until the AI proxy exists. I made the change on branch `p2/endpoints`, opened PR #8, waited for CI and merged.

My first tag pointed at the commit before the merge, which still had the placeholders. I deleted it and tagged the merge commit instead, which is acceptable because I am the only author and nobody depends on the tag.

```
2348e92 (HEAD -> main, tag: server-v0.5.0) Merge pull request #8 from Nahid-Hasan-Rayan/p2/endpoints
9695430 Set relay endpoint
5105213 Track B: engine, contracts, relay, tools
```

## 9. Still open

| Item | Plan |
|---|---|
| Branch protection on `main` | Settings, Branches, rule for `main`, require a pull request and the `ci` check |
| Oversize result on Render | Section 7.4 |
| KLGCC West geometry | OpenStreetMap has 20 water hazards, 1 green, 4 bunkers and no hole lines. Hand mapping takes about 3 to 4 hours |
| Phone spike | `docs/PHONE-SPIKE.md` |
| Delete the extra repository `MyCaddy-NHR` | When convenient |

## 10. Habits

Open `/health` five minutes before any demo. Never commit anything from `keys/` or a `.pem` file. Make every change on a branch and merge after CI is green.
