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
  // NHR: app code has its own test settings
  app?: true;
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
  { file: "engine/src/twin.ts", from: "export const MIN_VISITS = 8;", to: "export const MIN_VISITS = 7;", tests: ["engine/test/twin"], why: "visits needed for a tendency" },
  { file: "engine/src/load.ts", from: "export const WEIGHTS = { ignored: 35,", to: "export const WEIGHTS = { ignored: 30,", tests: ["engine/test/load"], why: "load weight changed" },
  { file: "engine/src/load.ts", from: 'if (score <= 60) return "brief";', to: 'if (score < 60) return "brief";', tests: ["engine/test/load"], why: "talk level edge at 60" },
  { file: "engine/src/guard.ts", from: "Math.abs(a - n) <= tolerance", to: "Math.abs(a - n) < tolerance", tests: ["engine/test/guard", "tools/fuzz"], why: "guard rejects exact matches" },
  { file: "engine/src/scoring.ts", from: "if (target && key(target) === key(e) && target.id !== e.id) hidden.add(target.id);", to: "if (target && target.id !== e.id) hidden.add(target.id);", tests: ["engine/test/scoring"], why: "correction can hide another player's score" },
  { file: "engine/src/priors.ts", from: "export const YARD = 0.9144;", to: "export const YARD = 0.9;", tests: ["engine/test/priors"], why: "yard length" },
  { file: "server/relay/src/relay.ts", from: "if (lobby.events.has(e.id)) continue;", to: "if (false) continue;", tests: ["server/relay/test/relay"], why: "events not deduped" },
  { file: "server/relay/src/relay.ts", from: "\n    if (this.seated(lobby).length >= RULES.maxPlayers)", to: "\n    if (this.seated(lobby).length > RULES.maxPlayers)", tests: ["server/relay/test/relay"], why: "player cap off by one" },
  { file: "server/relay/src/relay.ts", from: "return a.length === b.length && timingSafeEqual(a, b);", to: "return true;", tests: ["server/relay/test"], why: "organiser token not checked" },
  { file: "server/relay/src/relay.ts", from: "x.id !== RULES.organiserId && x.deviceId === msg.deviceId", to: "x.deviceId === msg.deviceId", tests: ["server/relay/test/security"], why: "organiser takeover by device id" },
  { file: "server/relay/src/relay.ts", from: "private expired(l: Lobby) {\n    return this.now() >= l.expiresAt;", to: "private expired(l: Lobby) {\n    return this.now() > l.expiresAt;", tests: ["server/relay/test"], why: "expiry boundary" },
  { file: "server/relay/src/relay.ts", from: "if (this.limited(this.createLog, conn.address, CREATES_PER_MINUTE)) return this.fail(conn, \"RATE\");", to: "", tests: ["server/relay/test/security"], why: "lobby creation not limited" },
  { file: "tools/pack/canonical.ts", from: "const { signature: _signature, ...rest } = pack;", to: "const rest = pack;", tests: ["tools/pack"], why: "signature included in signed bytes" },
  { file: "tools/pack/validate.ts", from: "if (area(z.polygon) < 1)", to: "if (area(z.polygon) < 0)", tests: ["tools/pack"], why: "zero-area hazards accepted" },
  { file: "contracts/src/relay.ts", from: "joinAttemptsPerMinute: 10,", to: "joinAttemptsPerMinute: 11,", tests: ["server/relay/test/relay"], why: "join rate limit" },
  { file: "engine/src/gps.ts", from: "return Math.min(MAX_EFFECTIVE, Math.max(1, n / shared));", to: "return fixes;", tests: ["engine/test/gps"], why: "fixes treated as independent" },
  { file: "engine/src/gps.ts", from: "Math.max(1, n / shared)", to: "1 + ((n - 1) * intervalS) / CORRELATION_S", tests: ["engine/test/gps"], why: "margin shrinks faster than the error does" },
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
  { app: true, file: "app/src/core/shot.ts", from: "for (const h of hazards) if (inside(x, y, h)) return h.type;\n    if (inside(x, y, green)) return \"green\";", to: "if (inside(x, y, green)) return \"green\";\n    for (const h of hazards) if (inside(x, y, h)) return h.type;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "green checked before bunker" },
  { app: true, file: "app/src/core/shot.ts", from: "water: 1.25, ob: 2 }", to: "water: 0, ob: 2 }", tests: ["app/test/shot.test", "app/test/worked.test"], why: "water costs nothing" },
  { app: true, file: "app/src/core/shot.ts", from: "export const FAIRWAY_M = 16;", to: "export const FAIRWAY_M = 30;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "fairway twice as wide" },
  { app: true, file: "app/src/core/shot.ts", from: "const x = dx * along + dy * side, y = dy * along - dx * side;", to: "const x = dx * along - dy * side, y = dy * along + dx * side;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "left and right swapped in the spread" },
  { app: true, file: "app/src/core/shot.ts", from: "return haversine(from, c) >= haversine(hole.tee, c) - TEE_M;", to: "return haversine(from, c) >= haversine(hole.tee, c) + TEE_M;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "tee shot not recognised" },
  { app: true, file: "app/src/core/shot.ts", from: "(onTee || m.club !== \"Driver\")", to: "true", tests: ["app/test/shot.test", "app/test/worked.test"], why: "driver from the fairway" },
  { app: true, file: "app/src/core/shot.ts", from: "if (l === \"ob\") return 1 + far;", to: "if (l === \"ob\") return far;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "no penalty out of bounds" },
  { app: true, file: "app/src/core/shot.ts", from: "L.cost < R.cost ? \"left\" : \"right\"", to: "L.cost < R.cost ? \"right\" : \"left\"", tests: ["app/test/shot.test", "app/test/worked.test"], why: "wrong side to miss" },
  { app: true, file: "app/src/core/shot.ts", from: "const AIM_OFF = 0.02;", to: "const AIM_OFF = 0;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "aim moves for noise" },
  { app: true, file: "app/src/core/shot.ts", from: "options.sort((a, b) => a.r.strokes - b.r.strokes)", to: "options.sort((a, b) => b.r.strokes - a.r.strokes)", tests: ["app/test/shot.test", "app/test/worked.test"], why: "worst option first" },
  { app: true, file: "app/src/core/shot.ts", from: "Math.hypot(m.sd, gps)", to: "m.sd", tests: ["app/test/shot.test", "app/test/worked.test"], why: "GPS error ignored in the call" },
  { app: true, file: "app/src/core/shot.ts", from: "m.mean <= D + 18", to: "m.mean <= D + 60", tests: ["app/test/shot.test", "app/test/worked.test"], why: "clubs far too long allowed" },
  { app: true, file: "app/src/core/outbox.ts", from: "guard(m.text, [...m.facts, ...(m.names ?? []).flatMap(numbersIn)], 0.5)", to: "({ ok: true, invented: [] as number[] })", tests: ["app/test/core.test", "app/test/shot.test"], why: "number guard skipped" },
  { app: true, file: "app/src/core/outbox.ts", from: "return \"blocked\";", to: "", tests: ["app/test/core.test", "app/test/shot.test"], why: "blocked message still sent" },
  { app: true, file: "app/src/core/outbox.ts", from: "const NEVER_HELD: MessageType[] = [\"safety_alert\", \"scoring\"];", to: "const NEVER_HELD: MessageType[] = [\"scoring\"];", tests: ["app/test/core.test", "app/test/shot.test"], why: "safety alert held by quiet" },
  { app: true, file: "app/src/core/outbox.ts", from: "effectiveMode(c.mode, c.handicapRound, c.organiserLock)", to: "c.mode", tests: ["app/test/core.test", "app/test/shot.test"], why: "handicap round not forced to competition" },
  { app: true, file: "app/src/core/round.ts", from: "strokes: e.strokes ?? NR", to: "strokes: e.strokes ?? 0", tests: ["app/test/core.test"], why: "not recorded becomes zero" },
  { app: true, file: "app/src/core/round.ts", from: "n.strokes < 1 || n.strokes > 20", to: "n.strokes < 0 || n.strokes > 20", tests: ["app/test/core.test"], why: "score of zero accepted" },
  { app: true, file: "app/src/core/round.ts", from: "...(current ? { supersedes: current.eventId } : {})", to: "", tests: ["app/test/core.test"], why: "correction does not point to the old score" },
  { app: true, file: "app/src/core/leaders.ts", from: "if (best.length > 1) {", to: "if (best.length > 9) {", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "tie gives the token away" },
  { app: true, file: "app/src/core/leaders.ts", from: "if (s.some((x) => x.n == null)) break;", to: "if (s.some((x) => x.n == null)) continue;", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "unfinished hole skipped" },
  { app: true, file: "app/src/core/leaders.ts", from: "a.toPar - b.toPar || b.holes - a.holes", to: "a.strokes - b.strokes", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "leader by strokes, not by par" },
  { app: true, file: "app/src/core/leaders.ts", from: "if (n < 1 || n > 20) return null;", to: "", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "spoken score out of range" },
  { app: true, file: "app/src/core/distance.ts", from: "> OFF_HOLE_M", to: "> OFF_HOLE_M * 100", tests: ["app/test/core.test", "app/test/worked.test"], why: "advice given far from the hole" },
  { app: true, file: "app/src/core/distance.ts", from: "const k = 1 / Math.max(1, f.radius68) ** 2;", to: "const k = 1;", tests: ["app/test/core.test", "app/test/worked.test"], why: "poor fixes count as much as good ones" },
  { app: true, file: "app/src/core/distance.ts", from: "STILL_M + Math.max(last.radius68, f.radius68)", to: "9999", tests: ["app/test/core.test", "app/test/worked.test"], why: "average kept while walking" },
  { app: true, file: "app/src/core/twin.ts", from: "!s.practice || ++half % 2 === 0", to: "true", tests: ["app/test/worked.test"], why: "practice shots count in full" },
  { app: true, file: "app/src/core/twin.ts", from: "export const PRIOR_STRENGTH = 5;", to: "export const PRIOR_STRENGTH = 50;", tests: ["app/test/worked.test"], why: "golfer's own shots barely count" },
  { app: true, file: "app/src/core/session.ts", from: "return said.some((x) => {", to: "return [].some((x: { text: string; ts: number }) => {", tests: ["app/test/smartTalk.test"], why: "caddy answers its own voice" },
  { app: true, file: "app/src/core/arrive.ts", from: "if (now - this.since < STAY_MS) return false;", to: "", tests: ["app/test/shot.test"], why: "page turns while walking past a tee" },
  { app: true, file: "app/src/core/arrive.ts", from: "if (!(this.reached || scored) ||", to: "if (", tests: ["app/test/shot.test"], why: "page turns before the hole is played" },
  { app: true, file: "app/src/core/lobby.ts", from: "if (role === \"player\" && pid !== map.meLobby) return null;", to: "", tests: ["app/test/lobby.test"], why: "player sends another player's score" },
  { app: true, file: "app/src/core/lobby.ts", from: "s.phase === \"in\" && s.lock === \"competition\"", to: "false", tests: ["app/test/lobby.test"], why: "organiser lock ignored" },
  { app: true, file: "app/src/core/bothWays.ts", from: "ways.find(sure) ?? ways.find(maybe)", to: "ways[0]", tests: ["app/test/shot.test"], why: "second stream never used" },
  { file: "app/src/core/voicePack.ts", from: "if (!big) return null;", to: "if (!big) { a++; continue; }", tests: ["app/test/brain.test"], why: "unrecorded word silently dropped", app: true },
  { app: true, file: "app/src/core/shot.ts", from: "trees: 0.8, bunker: 0.5", to: "trees: 0.25, bunker: 0.5", tests: ["app/test/shot.test", "app/test/worked.test"], why: "trees cost the same as rough" },
  { app: true, file: "app/src/core/shot.ts", from: "bunker: 0.5, water", to: "bunker: 0, water", tests: ["app/test/shot.test", "app/test/worked.test"], why: "sand costs nothing" },
  { app: true, file: "app/src/core/shot.ts", from: "export const ROUGH_M = 34;", to: "export const ROUGH_M = 60;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "trees start much further out" },
  { app: true, file: "app/src/core/shot.ts", from: "export const CHIP_M = 35;", to: "export const CHIP_M = 20;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "chip range shorter" },
  { app: true, file: "app/src/core/shot.ts", from: "const SHORT_COST = 0.012;", to: "const SHORT_COST = 0;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "coming up short is free" },
  { app: true, file: "app/src/core/shot.ts", from: "const OFF_GRASS = 0.15;", to: "const OFF_GRASS = 0;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "aiming off the grass is free" },
  { app: true, file: "app/src/core/shot.ts", from: "Math.hypot(m.across, gps * 0.5)", to: "m.across", tests: ["app/test/shot.test", "app/test/worked.test"], why: "GPS error ignored sideways" },
  { app: true, file: "app/src/core/shot.ts", from: "D < short.mean * 0.8", to: "D < short.mean * 0.5", tests: ["app/test/shot.test", "app/test/worked.test"], why: "part swing hardly used" },
  { app: true, file: "app/src/core/shot.ts", from: "bad[k] >= 0.12", to: "bad[k] >= 0.6", tests: ["app/test/shot.test", "app/test/worked.test"], why: "danger rarely named" },
  { app: true, file: "app/src/core/shot.ts", from: "< 0.12 ? null : L.cost", to: "< 2 ? null : L.cost", tests: ["app/test/shot.test", "app/test/worked.test"], why: "side to miss rarely given" },
  { app: true, file: "app/src/core/shot.ts", from: "after.mean < leave - 12 ? null", to: "false ? null", tests: ["app/test/shot.test", "app/test/worked.test"], why: "next club named when nothing gets there" },
  { app: true, file: "app/src/core/shot.ts", from: "const l = g.lie(x, y);\n    strokes += wa * wb", to: "const l = g.lie(x, y);\n    strokes += wa", tests: ["app/test/shot.test", "app/test/worked.test"], why: "side weights dropped" },
  { app: true, file: "app/src/core/leaders.ts", from: "carried = 0;\n  }\n  return", to: "\n  }\n  return", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "tokens not reset after a win" },
  { app: true, file: "app/src/core/distance.ts", from: "export const STILL_M = 4;", to: "export const STILL_M = 40;", tests: ["app/test/core.test", "app/test/worked.test"], why: "walks still averaged" },
  { app: true, file: "app/src/core/twin.ts", from: "m.mean < distance ? 4 : 0", to: "m.mean < distance ? 0 : 4", tests: ["app/test/core.test", "app/test/worked.test"], why: "leans short instead of long" },
  { app: true, file: "app/src/core/twin.ts", from: "export const PRIOR_SD = 0.18;", to: "export const PRIOR_SD = 0.05;", tests: ["app/test/core.test", "app/test/shot.test", "app/test/worked.test"], why: "starting spread far too narrow" },
  { app: true, file: "app/src/core/shot.ts", from: "const SHORT_M = 5;", to: "const SHORT_M = 25;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "short shots free up to 25 m" },
  { app: true, file: "app/src/core/shot.ts", from: "const SHORT_MOST = 0.3;", to: "const SHORT_MOST = 0.05;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "short penalty capped too low" },
  { app: true, file: "app/src/core/shot.ts", from: "m.mean >= Math.min(D, longest) * 0.45", to: "m.mean >= Math.min(D, longest) * 0.9", tests: ["app/test/shot.test", "app/test/worked.test"], why: "shorter clubs never tried" },
  { app: true, file: "app/src/core/shot.ts", from: "near < 22 ?", to: "near < 0 ?", tests: ["app/test/shot.test", "app/test/worked.test"], why: "rough right beside the green" },
  { app: true, file: "app/src/core/shot.ts", from: "Math.hypot(x - last.x, y - last.y) - 10", to: "Math.hypot(x - last.x, y - last.y) + 30", tests: ["app/test/shot.test", "app/test/worked.test"], why: "long of the green counts as trees" },
  { app: true, file: "app/src/core/shot.ts", from: "m.mean + m.sd >= D - 12", to: "m.mean + m.sd >= D + 40", tests: ["app/test/shot.test", "app/test/worked.test"], why: "shots at the green described as positioning" },
  { app: true, file: "app/src/core/shot.ts", from: "leave = approach ? 0 : Math.hypot(landing.x - g.pin.x, landing.y - g.pin.y)", to: "leave = approach ? 0 : D", tests: ["app/test/shot.test", "app/test/worked.test"], why: "distance left is wrong" },
  { app: true, file: "app/src/core/shot.ts", from: "options.slice(0, 3)", to: "options.slice(0, 1)", tests: ["app/test/shot.test", "app/test/worked.test"], why: "why has nothing to compare with" },
  { app: true, file: "app/src/core/shot.ts", from: "side = m.bias + sign * b * m.across", to: "side = sign * b * m.across", tests: ["app/test/shot.test", "app/test/worked.test"], why: "usual miss ignored when choosing a side" },
  { app: true, file: "app/src/core/shot.ts", from: "bias: 0 };", to: "bias: 30 };", tests: ["app/test/shot.test", "app/test/worked.test"], why: "part swing pushed sideways" },
  { app: true, file: "app/src/core/callText.ts", from: "const STRAIGHT_M = 3;", to: "const STRAIGHT_M = 12;", tests: ["app/test/shot.test", "app/test/worked.test"], why: "aim off the pin not spoken" },
  { app: true, file: "app/src/core/callText.ts", from: "c.miss === \"left\" ? w.right : w.left", to: "c.miss === \"left\" ? w.left : w.right", tests: ["app/test/shot.test", "app/test/worked.test"], why: "danger said on the wrong side" },
  { app: true, file: "app/src/core/callText.ts", from: "gain < LEVEL", to: "gain < 1", tests: ["app/test/shot.test", "app/test/worked.test"], why: "every club called nearly the same" },
  { app: true, file: "app/src/core/leaders.ts", from: "r.place = 1 + on.filter((x) => x.toPar < r.toPar).length;", to: "r.place = 1 + on.indexOf(r);", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "ties given different places" },
  { app: true, file: "app/src/core/leaders.ts", from: "me.toPar - top[0]!.toPar", to: "me.toPar", tests: ["app/test/leaders.test", "app/test/worked.test"], why: "strokes behind counted from par" },
  { app: true, file: "app/src/core/distance.ts", from: "haversine(asked, now) > Math.max(10, giveOrTake)", to: "haversine(asked, now) > 100", tests: ["app/test/core.test", "app/test/worked.test"], why: "old advice kept after walking on" },
  { app: true, file: "app/src/core/distance.ts", from: "(pin === \"front\" ? 0.25 : 0.75);\n  const b =", to: "(pin === \"front\" ? 0.75 : 0.25);\n  const b =", tests: ["app/test/core.test", "app/test/worked.test"], why: "front and back pin swapped" },
  { app: true, file: "app/src/core/distance.ts", from: "radii[Math.floor(n / 2)]!", to: "radii[0]!", tests: ["app/test/core.test", "app/test/worked.test"], why: "best accuracy claimed instead of the middle one" },
  { app: true, file: "app/src/core/twin.ts", from: "filter((x) => !x.practice)", to: "filter(() => true)", tests: ["app/test/demoData.test", "app/test/core.test", "app/test/worked.test"], why: "practice shots raise a drift note" },
  { app: true, file: "app/src/core/echo.ts", from: 'if (late > ECHO_MS) continue;', to: 'if (late > 0) continue;', tests: ["app/test/echo.test"], why: "tail of its own sentence answered" },
  { app: true, file: "app/src/core/echo.ts", from: 'return cut && isScrap(rest) ? "" : rest;', to: 'return cut ? "" : rest;', tests: ["app/test/echo.test"], why: "request after an echo lost" },
  { app: true, file: "app/src/core/keeper.ts", from: 'if (level > -8) heardAt = now;', to: 'heardAt = now;', tests: ["app/test/echo.test"], why: "perfect silence taken for a room" },
  { app: true, file: "app/src/core/keeper.ts", from: 'this.tries >= MANY ? REST_MS : DEAD_MS', to: 'this.tries >= MANY ? 1e12 : DEAD_MS', tests: ["app/test/echo.test"], why: "keeper gives up" },
  { app: true, file: "app/src/core/oneVoice.ts", from: 'held = false;\n      arm?.(talkLimit(line, inner.rate));\n      inner.resume?.();', to: 'held = false;', tests: ["app/test/echo.test"], why: "held sentence never goes on" },
  { file: "server/relay/src/relay.ts", from: "g.size - g.guests - this.seated(l).length", to: "g.size - this.seated(l).length", tests: ["server/relay/test/board.test"], why: "guests without a phone not counted" },
  { file: "server/relay/src/relay.ts", from: "p.approved && !p.left", to: "p.approved", tests: ["server/relay/test/board.test"], why: "a player who left keeps the seat" },
  { file: "server/relay/src/relay.ts", from: "if (l.events.size) playing++;", to: "if (l.listing) playing++;", tests: ["server/relay/test/board.test"], why: "groups counted as playing before a score" },
  { file: "server/relay/src/relay.ts", from: "host: publicName(org.name)", to: "host: org.name", tests: ["server/relay/test/board.test"], why: "unchecked name shown to strangers" },
  { file: "server/relay/src/relay.ts", from: "if (!org.conn && t - org.lastSeen > HOST_GONE_MS) return 0;", to: "", tests: ["server/relay/test/board.test"], why: "group stays open with no organiser" },
  { file: "server/relay/src/relay.ts", from: ".slice(0, RULES.maxListed)", to: "", tests: ["server/relay/test/board.test"], why: "board without a limit" },
  { app: true, file: "app/src/core/cardRead.ts", from: "export const SURE = 0.9;", to: "export const SURE = 0;", tests: ["app/test/cardRead.test"], why: "unsure scores saved without asking" },
  { app: true, file: "app/src/core/history.ts", from: "if (line.some((x) => x == null)) return { past: next, full: others };", to: "", tests: ["app/test/together.test"], why: "an unfinished round counted as a full one" },
  { app: true, file: "app/src/core/history.ts", from: "r.putts[i]! >= strokes", to: "r.putts[i]! > 99", tests: ["app/test/together.test"], why: "putts kept that no longer fit the score" },
  { app: true, file: "app/src/core/lobby.ts", from: "s.since < round.endedAt", to: "true", tests: ["app/test/together.test"], why: "last round's scores sent to a new group" },
  { app: true, file: "app/src/core/lobby.ts", from: "s.phase === \"idle\" && s.since !== null && s.error === null", to: "s.phase === \"idle\" && s.link === \"online\"", tests: ["app/test/together.test"], why: "no sign while the server wakes" },
  { app: true, file: "app/src/core/lobbyClient.ts", from: "catch { kept.set(k, value); }", to: "catch {}", tests: ["app/test/together.test"], why: "group lost when the keystore fails" },
  { app: true, file: "app/src/core/echo.ts", from: "tidy(spokenText(text)).replace", to: "tidy(text).replace", tests: ["app/test/echo.test"], why: "a line compared as written, not as said" },
  { app: true, file: "app/src/core/echo.ts", from: "late <= SAME_BREATH_MS &&", to: "", tests: ["app/test/echo.test"], why: "a golfer's short answer dropped as an echo" },
  { app: true, file: "app/src/core/teachName.ts", from: "uris.forEach(o.remove);", to: "", tests: ["app/test/echo.test"], why: "recordings of the voice left on the phone" },
  { app: true, file: "app/src/core/teachName.ts", from: "fits >= LEAST", to: "fits >= 1", tests: ["app/test/echo.test"], why: "learning from words that do not fit together" },
  { file: "app/src/core/dialog.ts", from: "clear && before === null && strokes", to: "clear && strokes", tests: ["app/test/golfAsk"], why: "a score on the card is replaced without asking", app: true },
  { file: "app/src/core/dialog.ts", from: "c.saveAtOnce && clear &&", to: "c.saveAtOnce &&", tests: ["app/test/golfAsk"], why: "a guessed number is stored without asking", app: true },
  { file: "app/src/core/dialog.ts", from: "if (c.saveAtOnce && clear", to: "if (clear", tests: ["app/test/golfAsk"], why: "a card that counts is not read back", app: true },
  { file: "app/src/core/dialog.ts", from: ">= SPEAKER_TRUST && own.player.me);", to: ">= SPEAKER_TRUST);", tests: ["app/test/golfAsk"], why: "another golfer's voice stores a score at once", app: true },
  { file: "app/src/core/dialog.ts", from: "if (!last || since > UNDO_MS) return null;", to: "if (!last) return null;", tests: ["app/test/golfAsk"], why: "undo reaches back for ever", app: true },
  { file: "app/src/core/golfAsk.ts", from: "const s = MAYBE.test(tidy(heard)) ? null : scoreIn(t, c);", to: "const s = scoreIn(t, c);", tests: ["app/test/golfAsk"], why: "a hope is stored as a score", app: true },
  { file: "app/src/core/golfAsk.ts", from: "return t in LIKE ? { n: LIKE[t]!, exact: false } : null;", to: "return t in LIKE ? { n: LIKE[t]!, exact: true } : null;", tests: ["app/test/golfAsk"], why: "a sound-alike number counts as clear", app: true },
  { file: "app/src/core/dialog.ts", from: "(SAFETY.test(clean) && !(a.kind", to: "(false && !(a.kind", tests: ["app/test/dialog"], why: "a siren is answered with a club", app: true },
  { file: "engine/src/flight.ts", from: "lift: 0.4822", to: "lift: 0.54", tests: ["engine/test/flight"], why: "lift of another ball" },
  { file: "engine/src/flight.ts", from: "const cd = a.drag + a.dragSpin * s;", to: "const cd = a.drag;", tests: ["engine/test/flight"], why: "spin adds no drag" },
  { file: "engine/src/flight.ts", from: "pz - (o.wind ? o.wind.across * g : 0)", to: "pz + (o.wind ? o.wind.across * g : 0)", tests: ["engine/test/flight"], why: "crosswind pushes the wrong way" },
  { file: "engine/src/swing.ts", from: "d.face * s.faceShare + d.path * (1 - s.faceShare)", to: "d.path * s.faceShare + d.face * (1 - s.faceShare)", tests: ["engine/test/flight"], why: "the ball starts where the path points" },
  { file: "engine/src/swing.ts", from: "const open = d.face - d.path;", to: "const open = d.path - d.face;", tests: ["engine/test/flight"], why: "the ball bends towards the path" },
  { file: "engine/src/swing.ts", from: "gains.sort((a, b) => b.gain - a.gain)", to: "gains.sort((a, b) => a.gain - b.gain)", tests: ["engine/test/flight"], why: "the least useful advice comes first" },
  { file: "engine/src/tutor.ts", from: "if (x < low) (low = x), (best = c);", to: "if (x > low || low === Infinity) (low = x), (best = c);", tests: ["engine/test/flight"], why: "the tutor asks what is known best" },
  { file: "engine/src/tutor.ts", from: "if (c === last) continue;", to: "", tests: ["engine/test/flight"], why: "the same question twice in a row" },
  { file: "app/src/core/twin.ts", from: "const rest = said.filter((x) => x.c !== c);", to: "const rest = said;", tests: ["app/test/lab.test"], why: "a club's own shots count twice", app: true },
  { file: "app/src/core/twin.ts", from: "bagModels(stated, every.slice(0, from + i))", to: "bagModels(stated, every)", tests: ["app/test/lab.test"], why: "the twin has seen the shot it guesses", app: true },
  { file: "app/src/core/gpsPace.ts", from: "this.slow = false;\n      return was;", to: "return was;", tests: ["app/test/lab.test"], why: "the GPS stays slow when the golfer walks", app: true },
  { file: "app/src/core/lab.ts", from: "const open = (d.face - d.path) * hand;", to: "const open = d.face - d.path;", tests: ["app/test/lab.test"], why: "left-handed golfers are told the opposite", app: true },
  { file: "app/src/core/sky.ts", from: "const SAME_MS = 20_000", to: "const SAME_MS = 0", tests: ["app/test/watch.test"], why: "one roll of thunder is asked about again and again", app: true },
  { file: "app/src/core/sky.ts", from: "const again = !fine && s.asked?.kind === h.kind &&", to: "const again = false && s.asked?.kind === h.kind &&", tests: ["app/test/watch.test"], why: "a second thunder never stops play", app: true },
  { file: "app/src/core/sky.ts", from: "if (c.holding) return { state: { ...s, last }, act: \"more\" };", to: "", tests: ["app/test/watch.test"], why: "thunder during the wait does not start it afresh", app: true },
  { file: "app/src/core/sky.ts", from: "if (c.siren) return {", to: "if (false) return {", tests: ["app/test/watch.test"], why: "all good waves the club siren away", app: true },
  { file: "app/src/core/sky.ts", from: "c.sinceMin < RESUME_AFTER_MIN", to: "c.sinceMin < 5", tests: ["app/test/watch.test"], why: "all good cuts the thirty minutes short", app: true },
  { file: "app/src/core/sky.ts", from: ": fine ? SURE_AFTER_FINE :", to: ": fine ? 0.35 :", tests: ["app/test/watch.test"], why: "after all good the caddy is as jumpy as before", app: true },
  { file: "app/src/core/heat.ts", from: "h.feels >= d.told.feels + RISE_C", to: "h.feels >= d.told.feels + 20", tests: ["app/test/watch.test"], why: "a rising forecast is kept quiet", app: true },
  { file: "app/src/core/heat.ts", from: "danger: 15,", to: "danger: 60,", tests: ["app/test/watch.test"], why: "water once an hour in dangerous heat", app: true },
  { file: "app/src/core/heat.ts", from: "({ ...d, at: now })", to: "({ ...d })", tests: ["app/test/watch.test"], why: "a drink does not start the time again", app: true },
  { file: "app/src/core/rehearse.ts", from: "(s.miss * m.mean * far) / 150", to: "-(s.miss * m.mean * far) / 150", tests: ["app/test/rehearse.test"], why: "a miss to the right is a miss to the left", app: true },
  { file: "app/src/core/rehearse.ts", from: "mean: Math.max(10, m.mean + b.total - a.total)", to: "mean: m.mean", tests: ["app/test/rehearse.test"], why: "the wind does not reach the advice", app: true },
  { file: "app/src/core/rehearse.ts", from: "lie: \"rough\", strokes: s.strokes + 2, done: false };", to: "lie: \"rough\", strokes: s.strokes + 1, done: false };", tests: ["app/test/rehearse.test"], why: "water without a penalty", app: true },
  { file: "app/src/core/rehearse.ts", from: "const out: Way[] = [{ ...best, name: \"Lowest score\" }];", to: "const out: Way[] = [{ ...all[all.length - 1]!, name: \"Lowest score\" }];", tests: ["app/test/rehearse.test"], why: "the first club is called the best", app: true },
  { file: "app/src/core/plainAsk.ts", from: "if (HELP.test(t)) return", to: "if (false) return", tests: ["app/test/plainAsk.test"], why: "a call for help written in words is not understood", app: true },
  { file: "app/src/core/plainAsk.ts", from: "if (ILL.test(t)) return", to: "if (false) return", tests: ["app/test/plainAsk.test"], why: "I don't feel good becomes a note", app: true },
  { file: "app/src/core/plainAsk.ts", from: "!!p && !!SAME_WORDS[p.kind]?.test(t)", to: "false", tests: ["app/test/plainAsk.test"], why: "turn it on is no answer to turn it on", app: true },
  { file: "app/src/core/plainAsk.ts", from: "if (/^(?:one|1|won)$/.test(t) && !c.pending)", to: "if (false)", tests: ["app/test/plainAsk.test"], why: "one alone is offered as a hole in one", app: true },
  { file: "app/src/core/plainAsk.ts", from: "return /eng|ing/.test(l[1]!) ? \"speak english\" : \"speak malay\";", to: "return \"speak malay\";", tests: ["app/test/keep.test"], why: "asking for English gives Malay", app: true },
  { file: "app/src/core/dialog.ts", from: "if (isStopMisheard(tidy(bare)) &&", to: "if (false &&", tests: ["app/test/plainAsk.test"], why: "top does not stop the caddy", app: true },
  { file: "app/src/core/dialog.ts", from: "!isQuestion(said) && !isRequest(t) &&", to: "!isQuestion(said) &&", tests: ["app/test/plainAsk.test"], why: "a request is learned as an answer", app: true },
  { file: "app/src/core/voicePack.ts", from: "if (gone && known.length >= 3 && gone <= Math.max(1, words.length / 4))", to: "if (gone)", tests: ["app/test/keep.test"], why: "half a sentence of names is said as if it were whole", app: true },
  { file: "app/src/core/voicePack.ts", from: "return lost || !plan.length ?", to: "return !plan.length ?", tests: ["app/test/keep.test"], why: "the golfer is not told that something was left out", app: true },
  { file: "app/src/core/thread.ts", from: "if (i >= 0) at!.splice(i, 1);", to: "if (false) at!.splice(i, 1);", tests: ["app/test/keep.test"], why: "every line is shown twice", app: true },
  { file: "app/src/core/thread.ts", from: "else if (!(l.who === \"me\" && journal.some(", to: "else if (!(false && journal.some(", tests: ["app/test/keep.test"], why: "private words are shown in full", app: true },
  { file: "app/src/core/cool.ts", from: "was ? status > COOL : status >= WARM", to: "status >= WARM", tests: ["app/test/keep.test"], why: "warm flickers on and off", app: true },
  { file: "app/src/core/cool.ts", from: "!c.sheet && !c.alert &&", to: "!c.sheet &&", tests: ["app/test/keep.test"], why: "the dark screen covers a warning", app: true },
  { file: "app/src/brain/knowledgeMs.ts", from: "a.join(\"\").length > (best?.n ?? 0)", to: "!best", tests: ["app/test/keep.test"], why: "the first Malay answer wins, not the best", app: true },
  { file: "app/src/core/distance.ts", from: "haversine(mean, last) > far && haversine(mean, f) > far", to: "haversine(mean, f) > far", tests: ["app/test/ahead.test"], why: "one stray reading throws the average away", app: true },
  { file: "app/src/core/distance.ts", from: "this.fixes = [last];", to: "", tests: ["app/test/ahead.test"], why: "the position falls behind a walking golfer", app: true },
  { file: "app/src/core/pinpoint.ts", from: "n >= ENOUGH || (n > 0 && tookMs >= LONGEST_MS)", to: "n >= ENOUGH || tookMs >= LONGEST_MS", tests: ["app/test/ahead.test"], why: "a precise position without a single reading", app: true },
  { file: "app/src/core/pinpoint.ts", from: "2 ** tries", to: "1", tests: ["app/test/ahead.test"], why: "a silent phone is asked again without rest", app: true },
  { file: "app/src/core/cutting.ts", from: "sure >= SURE_STOP ||", to: "sure >= 0.4 ||", tests: ["app/test/ahead.test"], why: "a doubtful stop ends the sentence", app: true },
  { file: "app/src/core/cutting.ts", from: "now - this.held < TWICE_MS) return \"stop\"", to: "false) return \"stop\"", tests: ["app/test/ahead.test"], why: "saying stop twice does nothing", app: true },
  { file: "app/src/core/cutting.ts", from: "k && (n <= 3 ||", to: "k && (true ||", tests: ["app/test/ahead.test"], why: "talk in the room stops the caddy", app: true },
  { file: "app/src/core/skies.ts", from: "kind === \"storm\" ? { rain: now } : {}", to: "{}", tests: ["app/test/ahead.test"], why: "rain announced right after the storm", app: true },
  { file: "app/src/core/skies.ts", from: "k > 0 && k <= AHEAD_H", to: "k > 0", tests: ["app/test/ahead.test"], why: "rain far away is warned about", app: true },
  { file: "app/src/core/round.ts", from: "(!r.demo || mode === \"competition\")", to: "!r.demo", tests: ["app/test/demo.test"], why: "the simulator opens in Competition", app: true },
  { file: "app/src/adapters/demoRelay.ts", from: "if (sent.has(id)) continue;", to: "", tests: ["app/test/demo.test"], why: "simulated players score a hole twice", app: true },
  { file: "app/src/core/shot.ts", from: "side = dy * ex - dx * ey >= 0 ? 1 : -1", to: "side = dy * ex - dx * ey >= 0 ? -1 : 1", tests: ["app/test/shot.test"], why: "left and right of the middle swapped", app: true },
  { file: "engine/src/hazards.ts", from: "u1 < mean - 5 * sdAlong", to: "u1 < mean - 0 * sdAlong", tests: ["engine/test/gaps"], why: "water short of the landing spot is no risk" },
  { file: "engine/src/safety.ts", from: "hi += ((rh - 85) / 10)", to: "hi -= ((rh - 85) / 10)", tests: ["engine/test/gaps"], why: "very humid air feels cooler" },
  { file: "engine/src/estimate.ts", from: "a + (b - m) ** 2", to: "a - (b - m) ** 2", tests: ["engine/test/gaps"], why: "uneven rounds give a narrow range" },
  { file: "app/src/core/caddy.ts", from: "r(water.p * 100)", to: "r(water.p / 100)", tests: ["app/test/gaps"], why: "the chance of water under Why is always zero", app: true },
  { file: "app/src/core/online.ts", from: "15 * 60_000", to: "15 / 60_000", tests: ["app/test/gaps"], why: "the forecast is fetched at every look", app: true },
  { file: "app/src/screens/Caddy.tsx", from: 'ms0 ? "Batal"', to: 'ms ? "Batal"', tests: ["app/test/reminders"], why: "a Malay button on an English page", app: true },
  { file: "app/src/core/sky.ts", from: `return kind === "siren" ? 'Saya rasa`, to: `return kind !== "siren" ? 'Saya rasa`, tests: ["app/test/gaps"], why: "thunder is called a siren in Malay", app: true },
];

const vitest = (m: Mutant) => spawnSync("npx", ["vitest", "run", ...(m.app ? ["--config", "vitest.app.config.ts"] : []), ...m.tests], { encoding: "utf8", timeout: 120_000 }).status === 0;

// NHR: run; a mistake counts as caught only when the same tests pass without it, so a missing test file cannot score
export function run(list = mutants) {
  const results: { m: Mutant; killed: boolean; note: string }[] = [];
  const clean = new Map<string, boolean>();
  for (const m of list) {
    const original = readFileSync(m.file, "utf8");
    if (!original.includes(m.from)) {
      results.push({ m, killed: false, note: "pattern not found" });
      continue;
    }
    const set = m.tests.join(" ");
    if (!clean.has(set)) clean.set(set, vitest(m));
    if (!clean.get(set)) {
      results.push({ m, killed: false, note: "tests already fail" });
      continue;
    }
    try {
      writeFileSync(m.file, original.replace(m.from, () => m.to));
      const killed = !vitest(m);
      results.push({ m, killed, note: killed ? "killed" : "SURVIVED" });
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
