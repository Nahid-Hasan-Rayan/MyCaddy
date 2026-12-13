// NHR - Nahid Hasan Rayan
// mutate.ts: small mutation test, breaks key logic one line at a time and checks the tests notice
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// NHR: mutant type
export interface Mutant {
  file: string;
  from: string;
  to: string;
  tests: string[];
  why: string;
}

// NHR: mutants
export const mutants: Mutant[] = [
  { file: "engine/src/rules.ts", from: 'if (level === "request") return ask.requested === true;', to: 'if (level === "request") return true;', tests: ["engine/test/rules"], why: "request-only messages always allowed" },
  { file: "engine/src/rules.ts", from: 'if (mode === "competition" && !flags.distanceAllowed)', to: "if (false)", tests: ["engine/test/rules"], why: "devices-banned column ignored" },
  { file: "engine/src/rules.ts", from: 'club_chart: row("yes", "yes", "yes", "yes", "prior_rounds", "no")', to: 'club_chart: row("yes", "yes", "yes", "yes", "yes", "no")', tests: ["engine/test/rules"], why: "club chart open in Competition" },
  { file: "engine/src/hazards.ts", from: 'if (p < 0.1) return "low";', to: 'if (p <= 0.1) return "low";', tests: ["engine/test/hazards"], why: "band edge at 10%" },
  { file: "engine/src/hazards.ts", from: 'if (p <= 0.3) return "tight";', to: 'if (p < 0.3) return "tight";', tests: ["engine/test/hazards"], why: "band edge at 30%" },
  { file: "engine/src/hazards.ts", from: "sd * sd + gpsAccuracy * gpsAccuracy + geometryError * geometryError", to: "sd * sd + gpsAccuracy * gpsAccuracy - geometryError * geometryError", tests: ["engine/test/hazards"], why: "geometry error subtracted" },
  { file: "engine/src/hazards.ts", from: "return radius * RADIUS68_TO_SIGMA;", to: "return radius;", tests: ["engine/test/hazards"], why: "GPS radius not converted" },
  { file: "engine/src/twin.ts", from: "export const MAJORITY = 0.6;", to: "export const MAJORITY = 0.5;", tests: ["engine/test/twin"], why: "miss majority threshold" },
  { file: "engine/src/twin.ts", from: "export const MIN_VISITS = 3;", to: "export const MIN_VISITS = 2;", tests: ["engine/test/twin"], why: "visits needed for a tendency" },
  { file: "engine/src/load.ts", from: "export const WEIGHTS = { ignored: 35,", to: "export const WEIGHTS = { ignored: 30,", tests: ["engine/test/load"], why: "load weight changed" },
  { file: "engine/src/load.ts", from: 'if (score <= 60) return "brief";', to: 'if (score < 60) return "brief";', tests: ["engine/test/load"], why: "talk level edge at 60" },
  { file: "engine/src/guard.ts", from: "Math.abs(a - n) <= tolerance", to: "Math.abs(a - n) < tolerance", tests: ["engine/test/guard", "tools/fuzz"], why: "guard rejects exact matches" },
  { file: "engine/src/scoring.ts", from: "if (target && key(target) === key(e) && target.id !== e.id) hidden.add(target.id);", to: "if (target && target.id !== e.id) hidden.add(target.id);", tests: ["engine/test/scoring"], why: "correction can hide another player's score" },
  { file: "engine/src/priors.ts", from: "export const YARD = 0.9144;", to: "export const YARD = 0.9;", tests: ["engine/test/priors"], why: "yard length" },
  { file: "server/relay/src/relay.ts", from: "if (lobby.events.has(e.id)) continue;", to: "if (false) continue;", tests: ["server/relay/test/relay"], why: "events not deduped" },
  { file: "server/relay/src/relay.ts", from: "if (lobby.players.size >= RULES.maxPlayers) return this.fail(conn, \"CAP\");", to: "if (lobby.players.size > RULES.maxPlayers) return this.fail(conn, \"CAP\");", tests: ["server/relay/test/relay"], why: "player cap off by one" },
  { file: "server/relay/src/relay.ts", from: "return a.length === b.length && timingSafeEqual(a, b);", to: "return true;", tests: ["server/relay/test"], why: "organiser token not checked" },
  { file: "server/relay/src/relay.ts", from: "x.id !== RULES.organiserId && x.deviceId === msg.deviceId", to: "x.deviceId === msg.deviceId", tests: ["server/relay/test/security"], why: "organiser takeover by device id" },
  { file: "server/relay/src/relay.ts", from: "private expired(l: Lobby) {\n    return this.now() >= l.expiresAt;", to: "private expired(l: Lobby) {\n    return this.now() > l.expiresAt;", tests: ["server/relay/test"], why: "expiry boundary" },
  { file: "server/relay/src/relay.ts", from: "if (this.limited(this.createLog, conn.address, CREATES_PER_MINUTE)) return this.fail(conn, \"RATE\");", to: "", tests: ["server/relay/test/security"], why: "lobby creation not limited" },
  { file: "tools/pack/canonical.ts", from: "const { signature: _signature, ...rest } = pack;", to: "const rest = pack;", tests: ["tools/pack"], why: "signature included in signed bytes" },
  { file: "tools/pack/validate.ts", from: "if (area(z.polygon) < 1)", to: "if (area(z.polygon) < 0)", tests: ["tools/pack"], why: "zero-area hazards accepted" },
  { file: "contracts/src/relay.ts", from: "joinAttemptsPerMinute: 10,", to: "joinAttemptsPerMinute: 11,", tests: ["server/relay/test/relay"], why: "join rate limit" },
  { file: "engine/src/gps.ts", from: "return Math.min(MAX_EFFECTIVE, 1 + spanS / CORRELATION_S);", to: "return fixes;", tests: ["engine/test/gps"], why: "fixes treated as independent" },
  { file: "engine/src/gps.ts", from: "return Math.max(GPS_FLOOR_M, one / Math.sqrt(effectiveFixes(fixes, intervalS)));", to: "return one / Math.sqrt(effectiveFixes(fixes, intervalS));", tests: ["engine/test/gps"], why: "GPS floor removed" },
  { file: "engine/src/gps.ts", from: "const pin = i.pinMarked ? PIN_MARKED_M : PIN_GUESS_M;", to: "const pin = 0;", tests: ["engine/test/gps"], why: "pin error ignored" },
  { file: "engine/src/green.ts", from: "return fromMeters(mean, cx / (3 * area), cy / (3 * area));", to: "return mean;", tests: ["engine/test/green"], why: "vertex mean instead of area centroid" },
  { file: "engine/src/handicap.ts", from: "(strokeIndex <= h % 18 ? 1 : 0)", to: "(strokeIndex < h % 18 ? 1 : 0)", tests: ["engine/test/handicap"], why: "stroke index edge" },
  { file: "engine/src/handicap.ts", from: "return card.par + 2 + strokesReceived(courseHandicap, card.strokeIndex);", to: "return card.par + 2;", tests: ["engine/test/handicap"], why: "net double bogey ignores strokes" },
  { file: "engine/src/handicap.ts", from: "return Math.max(0, 2 + card.par", to: "return (2 + card.par", tests: ["engine/test/handicap"], why: "negative Stableford points" },
  { file: "engine/src/handicap.ts", from: "if (s == null) continue;", to: "if (s === undefined) continue;", tests: ["engine/test/handicap"], why: "not recorded counted as zero" },
  { file: "engine/src/handicap.ts", from: "return Math.round((index * slope) / 113 + (rating - par));", to: "return Math.round(index);", tests: ["tools/pack/layout"], why: "slope and rating ignored" },
  { file: "engine/src/strategy.ts", from: "if (!EXPLORE_MODES.includes(mode)) return", to: "if (false) return", tests: ["engine/test/strategy"], why: "explores in a round that counts" },
  { file: "engine/src/strategy.ts", from: "const ready = options.filter((o) => o.plays >= MIN_PLAYS);", to: "const ready = options;", tests: ["engine/test/strategy"], why: "advises before enough plays" },
  { file: "engine/src/strategy.ts", from: 'if (!adviceAllowed || mode === "competition")', to: "if (!adviceAllowed)", tests: ["engine/test/strategy"], why: "competition not blocked inside the learner" },
  { file: "engine/src/strategy.ts", from: "const ok = strokes <= par;", to: "const ok = strokes < par;", tests: ["engine/test/strategy"], why: "par not counted as a win" },
  { file: "engine/src/recall.ts", from: "const box = choice === card.answer ? Math.min(TOP_BOX, card.box + 1) : 1;", to: "const box = choice === card.answer ? card.box + 1 : card.box;", tests: ["engine/test/recall"], why: "wrong answers keep their box" },
  { file: "engine/src/recall.ts", from: "c.dueAt <= now", to: "c.dueAt < now", tests: ["engine/test/recall"], why: "due edge" },
  { file: "engine/src/practice.ts", from: "return hits >= d.need;", to: "return hits > d.need;", tests: ["engine/test/practice"], why: "target edge" },
  { file: "engine/src/practice.ts", from: "putting: TARGETS.putting / Math.max(1, s.putts),", to: "putting: s.putts / TARGETS.putting,", tests: ["engine/test/practice"], why: "putting ratio inverted" },
  { file: "engine/src/simulate.ts", from: 'if (i.duringRound) throw new Error("simulator is for planning before the round");', to: "", tests: ["engine/test/simulate"], why: "simulator usable during a round" },
  { file: "engine/src/simulate.ts", from: "return { head: w.speed * Math.cos(rel), cross: -w.speed * Math.sin(rel) };", to: "return { head: -w.speed * Math.cos(rel), cross: -w.speed * Math.sin(rel) };", tests: ["engine/test/simulate"], why: "headwind sign flipped" },
  { file: "engine/src/simulate.ts", from: "return mean * (head >= 0 ? 1 - HEAD_PER_MS * head : 1 - TAIL_PER_MS * head);", to: "return mean * (1 - HEAD_PER_MS * head);", tests: ["engine/test/simulate"], why: "tailwind treated like headwind" },
  { file: "engine/src/safety.ts", from: "if (sirenOn) return", to: "if (false) return", tests: ["engine/test/safety"], why: "siren ignored" },
  { file: "engine/src/safety.ts", from: "secondsFlashToBang <= FLASH_BANG_STOP_S", to: "secondsFlashToBang < FLASH_BANG_STOP_S", tests: ["engine/test/safety"], why: "30 s edge" },
  { file: "engine/src/safety.ts", from: 'if (hiC < 39.4) return "extreme_caution";', to: 'if (hiC < 45) return "extreme_caution";', tests: ["engine/test/safety"], why: "danger band edge" },
  { file: "engine/src/estimate.ts", from: "const sd = Math.max(MIN_SD,", to: "const sd = Math.max(0,", tests: ["engine/test/estimate"], why: "range can collapse" },
  { file: "engine/src/estimate.ts", from: "if (n < MIN_ROUNDS) return", to: "if (n < 1) return", tests: ["engine/test/estimate"], why: "too few rounds trusted" },
  { file: "engine/src/rules.ts", from: 'return handicapRound || organiserLock ? "competition" : chosen;', to: 'return organiserLock ? "competition" : chosen;', tests: ["engine/test/rules"], why: "handicap round not enforced" },
  { file: "engine/src/rules.ts", from: 'strategy: row("yes", "yes", "request", "yes", "no", "no")', to: 'strategy: row("yes", "yes", "request", "yes", "yes", "no")', tests: ["engine/test/rules"], why: "strategy allowed in competition" },
  { file: "tools/pack/layout.ts", from: "if (line) for (const w of water) if (nearLine(w.poly, line) <= reach)", to: "if (line) for (const w of water) if (true)", tests: ["tools/pack/layout"], why: "all water on every hole" },
  { file: "tools/pack/layout.ts", from: "if (row.waterSeen !== undefined && row.waterSeen !== hasWater)", to: "if (false)", tests: ["tools/pack/layout"], why: "scorecard water check disabled" },
  { file: "server/relay/src/relay.ts", from: "|| this.totalEvents >= MAX_TOTAL_EVENTS)", to: ")", tests: ["server/relay/test/relay"], why: "no whole-relay event cap" },
  { file: "server/relay/src/server.ts", from: "list[list.length - trustedHops]", to: "list[0]", tests: ["server/relay/test/address"], why: "spoofable left-most address" },
];

// NHR: run
export function run(list = mutants) {
  const results: { m: Mutant; killed: boolean; note: string }[] = [];
  for (const m of list) {
    const original = readFileSync(m.file, "utf8");
    if (!original.includes(m.from)) {
      results.push({ m, killed: false, note: "pattern not found" });
      continue;
    }
    try {
      writeFileSync(m.file, original.replace(m.from, m.to));
      const r = spawnSync("npx", ["vitest", "run", ...m.tests], { encoding: "utf8", timeout: 120_000 });
      results.push({ m, killed: r.status !== 0, note: r.status !== 0 ? "killed" : "SURVIVED" });
    } finally {
      writeFileSync(m.file, original);
    }
  }
  return results;
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const r = run();
  for (const x of r) console.log(`${x.note.padEnd(9)} ${x.m.file}  ${x.m.why}`);
  const killed = r.filter((x) => x.killed).length;
  console.log(`\nmutation score: ${killed}/${r.length} (${Math.round((100 * killed) / r.length)}%)`);
  process.exit(killed === r.length ? 0 : 1);
}
