<p align="center"><img src="docs/brand/mycaddy-logo-light.svg" alt="MyCaddy" width="320"></p>

# MyCaddy

A personal golf caddy for Android, with its engine, contracts, servers and evidence tools.
Author: Nahid Hasan Rayan.

## Layout

| Folder | What it holds |
|---|---|
| `app/` | Expo SDK 57 Android app: screens, adapters, lobby and voice input. |
| `engine/` | Pure TypeScript rules, hazard maths, twin and load logic. No react-native or expo imports. |
| `contracts/` | zod schemas, fixtures and `VERSION` for the relay, proxy, course pack and export. |
| `docs/brand/` | Logo, app icon sources and colours. |
| `server/` | Lobby relay (`relay/`) and the optional wording proxy (`ai-proxy/`, off by default). |
| `tools/` | Trace collector, course facts, OSM coverage, pack signer and builder, evidence scripts, fuzz, mutation test and relay probe. |
| `docs/` | Hosting limits, branch rules, course focus, generated trace table. |

## Install and run

```
npm ci
npm run typecheck
npm test
npm run trace
npm run engine:types
npx tsx tools/osm/coverage.ts path/to/export.geojson
npm run relay:sim
npm run quality:mutate
npm run quality:probe -- wss://your-relay
```

Node 22 or newer. `npm run trace` writes `docs/TRACE.md` and `docs/trace.json` from the `@TAG` markers in test titles.
`npm run engine:types` writes the `.d.ts` files to `engine/types/` for the app side.

## Rules for this repo

- Pure functions first, tests before wiring.
- Every server message is checked with zod. Unknown fields are dropped. Bad input gives `BAD`.
- Secrets only in environment variables.
- Bump `contracts/VERSION` on any contract change.
- Numbers and thresholds marked as proposals stay proposals until confirmed.
