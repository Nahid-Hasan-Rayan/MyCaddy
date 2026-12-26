// NHR - Nahid Hasan Rayan
// engine.js: built from engine/src by tools/site/build.mjs, do not edit by hand
"use strict";
var MyCaddyEngine = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key2 of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key2) && key2 !== except)
          __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // engine/src/index.ts
  var index_exports = {};
  __export(index_exports, {
    AERO: () => AERO,
    AIR: () => AIR,
    ALWAYS_ON: () => ALWAYS_ON,
    BANNED_INPUTS: () => BANNED_INPUTS,
    CAUSES: () => CAUSES,
    CHAT_MAX: () => CHAT_MAX,
    CORRELATION_S: () => CORRELATION_S,
    CROSS_PER_MS: () => CROSS_PER_MS,
    DRIFT_SD: () => DRIFT_SD,
    DRILLS: () => DRILLS,
    EXPLORE_MODES: () => EXPLORE_MODES,
    FLASH_BANG_STOP_S: () => FLASH_BANG_STOP_S,
    GEOMETRY_ERROR: () => GEOMETRY_ERROR,
    GPS_FLOOR_M: () => GPS_FLOOR_M,
    HALF_LIFE_DAYS: () => HALF_LIFE_DAYS,
    HANDICAP_WEIGHT: () => HANDICAP_WEIGHT,
    HEAD_PER_MS: () => HEAD_PER_MS,
    INTERVAL_DAYS: () => INTERVAL_DAYS,
    KL_SUNSET_MIN: () => KL_SUNSET_MIN,
    LEARNING_AT: () => LEARNING_AT,
    LEARN_WITH_WHY: () => LEARN_WITH_WHY,
    MAJORITY: () => MAJORITY,
    MATRIX: () => MATRIX,
    MAX_EFFECTIVE: () => MAX_EFFECTIVE,
    MESSAGE_TYPES: () => MESSAGE_TYPES,
    MIN_EARLIER: () => MIN_EARLIER,
    MIN_PLAYS: () => MIN_PLAYS,
    MIN_ROUNDS: () => MIN_ROUNDS,
    MIN_SD: () => MIN_SD,
    MIN_VISITS: () => MIN_VISITS,
    MODES: () => MODES,
    MPH: () => MPH,
    OVER_NET_PAR: () => OVER_NET_PAR,
    PIN_GUESS_M: () => PIN_GUESS_M,
    PIN_MARKED_M: () => PIN_MARKED_M,
    PURE: () => PURE,
    RADIUS68_TO_SIGMA: () => RADIUS68_TO_SIGMA,
    RECENT: () => RECENT,
    RELIABLE_AT: () => RELIABLE_AT,
    RESUME_AFTER_MIN: () => RESUME_AFTER_MIN,
    TAIL_PER_MS: () => TAIL_PER_MS,
    TARGETS: () => TARGETS,
    TOP_BOX: () => TOP_BOX,
    TUNNEL: () => TUNNEL,
    WEIGHTS: () => WEIGHTS,
    YARD: () => YARD,
    adviseTee: () => adviseTee,
    airAt: () => airAt,
    armSummary: () => armSummary,
    assessHazards: () => assessHazards,
    averagedGpsSigma: () => averagedGpsSigma,
    band: () => band,
    beta: () => beta,
    canSpeak: () => canSpeak,
    centroidOf: () => centroidOf,
    chatProblem: () => chatProblem,
    column: () => column,
    conflicts: () => conflicts,
    courseHandicap: () => courseHandicap,
    drift: () => drift,
    drillMet: () => drillMet,
    dueCards: () => dueCards,
    effectiveFixes: () => effectiveFixes,
    effectiveMode: () => effectiveMode,
    errorBudget: () => errorBudget,
    estimateScore: () => estimateScore,
    fly: () => fly,
    fromHandicap: () => fromHandicap,
    fromMeters: () => fromMeters,
    gamma: () => gamma,
    gpsSigmaFromRadius68: () => gpsSigmaFromRadius68,
    greenDistances: () => greenDistances,
    guard: () => guard,
    haversine: () => haversine,
    heatBand: () => heatBand,
    heatIndexC: () => heatIndexC,
    hit: () => hit,
    hitMany: () => hitMany,
    holesOfDaylight: () => holesOfDaylight,
    inverseNormal: () => inverseNormal,
    isAllowed: () => isAllowed,
    isBannedInput: () => isBannedInput,
    isPoorFix: () => isPoorFix,
    landingShare: () => landingShare,
    launch: () => launch,
    learn: () => learn,
    levelFor: () => levelFor,
    lightning: () => lightning,
    loadScore: () => loadScore,
    mastery: () => mastery,
    matchState: () => matchState,
    mergeEvents: () => mergeEvents,
    missOf: () => missOf,
    missTendency: () => missTendency,
    needsWhy: () => needsWhy,
    netDoubleBogey: () => netDoubleBogey,
    newCard: () => newCard,
    nextCause: () => nextCause,
    normal: () => normal,
    numbersIn: () => numbersIn,
    pHazard: () => pHazard,
    pHazard2D: () => pHazard2D,
    pShort: () => pShort,
    phi: () => phi,
    practicePlan: () => practicePlan,
    quality: () => quality,
    ratios: () => ratios,
    rayHits: () => rayHits,
    recordTee: () => recordTee,
    redact: () => redact,
    resolveScores: () => resolveScores,
    review: () => review,
    rollOut: () => rollOut,
    seeded: () => seeded,
    sevenIronSpreadYd: () => sevenIronSpreadYd,
    shapeOf: () => shapeOf,
    shotTwin: () => shotTwin,
    sigma: () => sigma,
    sigmaFromWithin: () => sigmaFromWithin,
    simulate: () => simulate,
    sizeFor: () => sizeFor,
    speedFor: () => speedFor,
    spreadPrior: () => spreadPrior,
    stablefordPoints: () => stablefordPoints,
    stormKm: () => stormKm,
    strokesReceived: () => strokesReceived,
    summarise: () => summarise,
    swingAt: () => swingAt,
    talkLevel: () => talkLevel,
    toFrame: () => toFrame,
    toMeters: () => toMeters,
    totals: () => totals,
    twinClub: () => twinClub,
    weakest: () => weakest,
    whatHelps: () => whatHelps,
    windCarry: () => windCarry,
    windComponents: () => windComponents
  });

  // engine/src/rules.ts
  var MODES = ["play", "learn", "relax", "practice", "competition"];
  var MESSAGE_TYPES = [
    "distance",
    "hazard_distance",
    "club_advice",
    "hazard_warning",
    "tee_insight",
    "twin_insight",
    "game_plan",
    "debrief",
    "club_chart",
    "strategy",
    "layup",
    "routine",
    "pace",
    "safety_alert",
    "scoring",
    "small_talk",
    "weather",
    "golf_note",
    "open_chat"
  ];
  var row = (play, learn2, relax, practice, competition, banned) => ({
    play,
    learn: learn2,
    relax,
    practice,
    competition,
    competition_banned: banned
  });
  var MATRIX = {
    distance: row("yes", "yes", "request", "yes", "yes", "no"),
    hazard_distance: row("yes", "yes", "request", "yes", "yes", "no"),
    club_advice: row("yes", "yes", "request", "yes", "no", "no"),
    hazard_warning: row("yes", "yes", "request", "yes", "no", "no"),
    tee_insight: row("yes", "yes", "no", "yes", "no", "no"),
    twin_insight: row("yes", "yes", "no", "yes", "no", "no"),
    game_plan: row("yes", "yes", "yes", "yes", "before_round", "no"),
    debrief: row("yes", "yes", "yes", "yes", "no", "no"),
    club_chart: row("yes", "yes", "yes", "yes", "prior_rounds", "no"),
    strategy: row("yes", "yes", "request", "yes", "no", "no"),
    layup: row("yes", "yes", "request", "yes", "no", "no"),
    routine: row("yes", "yes", "yes", "yes", "yes", "no"),
    pace: row("yes", "yes", "yes", "yes", "yes", "no"),
    safety_alert: row("yes", "yes", "yes", "yes", "yes", "yes"),
    scoring: row("yes", "yes", "yes", "yes", "yes", "yes"),
    // NHR: talk with no playing information in it: greetings, the time, Rules facts, the golfer's own likes
    small_talk: row("yes", "yes", "yes", "yes", "yes", "yes"),
    // NHR: a published forecast is allowed by Rule 4.3a(2); wind is never measured on the course
    weather: row("yes", "yes", "yes", "yes", "yes", "no"),
    // NHR: the golfer's own golf notes; stricter than the Rules need, so nothing in them can act as advice
    golf_note: row("yes", "yes", "yes", "yes", "no", "no"),
    // NHR: open answers from the internet cannot be checked, so none are given in Competition
    open_chat: row("yes", "yes", "yes", "yes", "no", "no")
  };
  var ALWAYS_ON = ["safety_alert", "scoring", "small_talk"];
  var LEARN_WITH_WHY = ["club_advice"];
  var BANNED_INPUTS = ["elevation", "slope", "plays_like", "heart_rate", "mental_state"];
  function isBannedInput(name) {
    const n = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
    return BANNED_INPUTS.includes(n);
  }
  function effectiveMode(chosen, handicapRound, organiserLock) {
    return handicapRound || organiserLock ? "competition" : chosen;
  }
  function column(mode, flags) {
    if (mode === "competition" && !flags.distanceAllowed) return "competition_banned";
    return mode;
  }
  function levelFor(type, mode, flags) {
    return MATRIX[type][column(mode, flags)];
  }
  function isAllowed(type, mode, flags, ask = {}) {
    const level = levelFor(type, mode, flags);
    if (level === "yes") return true;
    if (level === "request") return ask.requested === true;
    if (level === "before_round") return ask.madeBeforeRound === true;
    if (level === "prior_rounds") return ask.priorRoundsOnly === true;
    return false;
  }
  function needsWhy(type, mode) {
    return mode === "learn" && LEARN_WITH_WHY.includes(type);
  }

  // engine/src/hazards.ts
  var GEOMETRY_ERROR = {
    surveyed: 3,
    community: 8,
    virtual: 0,
    missing: 0
  };
  var EARTH_R = 6371e3;
  var RADIUS68_TO_SIGMA = 1 / Math.sqrt(-2 * Math.log(1 - 0.68));
  function gpsSigmaFromRadius68(radius) {
    return radius * RADIUS68_TO_SIGMA;
  }
  function erfc(x) {
    const z = Math.abs(x);
    const t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(
      -z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))
    );
    return x >= 0 ? r : 2 - r;
  }
  function phi(x) {
    return 0.5 * erfc(-x / Math.SQRT2);
  }
  function sigma(sd, gpsAccuracy, geometryError) {
    return Math.sqrt(sd * sd + gpsAccuracy * gpsAccuracy + geometryError * geometryError);
  }
  function pShort(d, mu, s) {
    return phi((d - mu) / s);
  }
  function pHazard(near, far, mu, s) {
    return phi((far - mu) / s) - phi((near - mu) / s);
  }
  function band(p) {
    if (p < 0.1) return "low";
    if (p <= 0.3) return "tight";
    return "high";
  }
  function toMeters(origin, p) {
    const k = Math.PI / 180;
    const x = (p.lng - origin.lng) * k * EARTH_R * Math.cos(origin.lat * k);
    const y = (p.lat - origin.lat) * k * EARTH_R;
    return { x, y };
  }
  function haversine(a, b) {
    const k = Math.PI / 180;
    const dLat = (b.lat - a.lat) * k;
    const dLng = (b.lng - a.lng) * k;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  var cross = (a, b) => a.x * b.y - a.y * b.x;
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if (a.y > pt.y !== b.y > pt.y && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  function rayHits(player, aim, polygon) {
    if (polygon.length < 3) return null;
    const a = toMeters(player, aim);
    const len = Math.hypot(a.x, a.y);
    if (len === 0) return null;
    const u = { x: a.x / len, y: a.y / len };
    const poly = polygon.map((p) => toMeters(player, p));
    const ts = [];
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const s = { x: p2.x - p1.x, y: p2.y - p1.y };
      const denom = cross(u, s);
      if (Math.abs(denom) < 1e-12) continue;
      const t = cross(p1, s) / denom;
      const w = cross(p1, u) / denom;
      if (t >= 0 && w >= 0 && w <= 1) ts.push(t);
    }
    const within = inside({ x: 0, y: 0 }, poly);
    if (ts.length === 0) return within ? { near: 0, far: 0 } : null;
    return { near: within ? 0 : Math.min(...ts), far: Math.max(...ts) };
  }
  function fromMeters(origin, east, north) {
    const k = Math.PI / 180;
    return { lat: origin.lat + north / EARTH_R / k, lng: origin.lng + east / (EARTH_R * Math.cos(origin.lat * k)) / k };
  }
  function toFrame(player, aim, polygon) {
    const a = toMeters(player, aim);
    const len = Math.hypot(a.x, a.y) || 1;
    const ux = a.x / len;
    const uy = a.y / len;
    return polygon.map((p) => {
      const m = toMeters(player, p);
      return { u: m.x * ux + m.y * uy, v: m.x * uy - m.y * ux };
    });
  }
  var GX = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)];
  var GW = [5 / 9, 8 / 9, 5 / 9];
  var ROOT_2PI = Math.sqrt(2 * Math.PI);
  function pHazard2D(poly, mean, sdAlong, sdAcross) {
    const n = poly.length;
    if (n < 3) return 0;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const q of poly) {
      if (q.u < u0) u0 = q.u;
      if (q.u > u1) u1 = q.u;
      if (q.v < v0) v0 = q.v;
      if (q.v > v1) v1 = q.v;
    }
    if (u0 > mean + 5 * sdAlong || u1 < mean - 5 * sdAlong || v0 > 5 * sdAcross || v1 < -5 * sdAcross) return 0;
    let total = 0;
    for (let i = 0; i < n; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % n];
      const xa = (p.u - mean) / sdAlong;
      const xb = (q.u - mean) / sdAlong;
      const dx = xb - xa;
      if (dx === 0 || xa > 5 && xb > 5 || xa < -5 && xb < -5) continue;
      const ya = p.v / sdAcross;
      const dy = q.v / sdAcross - ya;
      const cuts = Math.max(1, Math.ceil(2 * Math.max(Math.abs(dx), Math.abs(dy))));
      const half = 0.5 / cuts;
      let sum = 0;
      for (let k = 0; k < cuts; k++) {
        const mid = (2 * k + 1) * half;
        for (let g = 0; g < 3; g++) {
          const t = mid + half * GX[g];
          const x = xa + dx * t;
          if (x > 5 || x < -5) continue;
          sum += GW[g] * Math.exp(-0.5 * x * x) * phi(ya + dy * t);
        }
      }
      total += sum * half * dx / ROOT_2PI;
    }
    return Math.min(1, Math.abs(total));
  }
  function assessHazards(input) {
    if (input.source === "missing") return [];
    const g = GEOMETRY_ERROR[input.source];
    const sAlong = Math.max(sigma(input.club.sd, input.gpsAccuracy, g), 0.5);
    const sAcross = Math.max(sigma(input.club.across ?? input.club.sd, input.gpsAccuracy, g), 0.5);
    const out = [];
    for (const hazard of input.hazards) {
      const hit2 = rayHits(input.player, input.aim, hazard.polygon);
      const frame = toFrame(input.player, input.aim, hazard.polygon);
      const p = pHazard2D(frame, input.club.mean, sAlong, sAcross);
      if (!hit2 && p < 1e-3) continue;
      const near = hit2 ? hit2.near : Math.max(0, Math.min(...frame.map((q) => q.u)));
      const far = hit2 ? hit2.far : Math.max(0, Math.max(...frame.map((q) => q.u)));
      out.push({ hazard, near, far, p, pDepth: pHazard(near, far, input.club.mean, sAlong), band: band(p), pShortOfNear: pShort(near, input.club.mean, sAlong) });
    }
    return out.sort((x, y) => y.p - x.p);
  }

  // engine/src/twin.ts
  var LEARNING_AT = 5;
  var RELIABLE_AT = 15;
  var MIN_VISITS = 8;
  var MAJORITY = 0.6;
  var RECENT = 5;
  var DRIFT_SD = 1;
  var MIN_EARLIER = 20;
  function quality(n) {
    if (n >= RELIABLE_AT) return "reliable";
    if (n >= LEARNING_AT) return "learning";
    return "starter";
  }
  function twinClub(shots, prior, weights) {
    if (shots.length === 0) return { mean: prior.mean, sd: prior.sd, count: 0, quality: quality(0) };
    const w = (i) => weights?.[i] ?? 1;
    const n = shots.reduce((a, _b, i) => a + w(i), 0);
    const xbar = shots.reduce((a, b, i) => a + b * w(i), 0) / n;
    const ss = shots.reduce((a, b, i) => a + w(i) * (b - xbar) ** 2, 0);
    const k = prior.strength;
    const mean = (k * prior.mean + n * xbar) / (k + n);
    const variance = (k * prior.sd ** 2 + ss) / Math.max(k, k + n - 1);
    return { mean, sd: Math.sqrt(variance), count: shots.length, quality: quality(shots.length) };
  }
  function missTendency(visits) {
    if (visits.length < MIN_VISITS) return null;
    const counts = { left: 0, right: 0, short: 0, long: 0 };
    for (const v of visits) if (v !== "ok") counts[v]++;
    let best = null;
    for (const m of Object.keys(counts)) if (best === null || counts[m] > counts[best]) best = m;
    if (best === null || counts[best] / visits.length < MAJORITY) return null;
    return best;
  }
  function drift(shots) {
    if (shots.length < RECENT + MIN_EARLIER) return { flag: false, delta: 0 };
    const earlier = shots.slice(0, -RECENT);
    const recent = shots.slice(-RECENT);
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const m = avg(earlier);
    const sd = Math.max(1, Math.sqrt(earlier.reduce((a, b) => a + (b - m) ** 2, 0) / (earlier.length - 1)));
    const delta = avg(recent) - m;
    return { flag: Math.abs(delta) > DRIFT_SD * sd, delta };
  }

  // engine/src/load.ts
  var WEIGHTS = { ignored: 35, quiet: 30, pace: 20, stroke: 15 };
  var clamp01 = (x) => Math.min(1, Math.max(0, x));
  function loadScore(i) {
    if (i.gateBlocksMessages) return null;
    const ignored = clamp01(i.ignoredRecent / 3);
    const quiet = clamp01(i.quietRequests / 2);
    const pace = clamp01((i.recentHoles - 3) / 2);
    const stroke = clamp01((90 - i.secsSinceStroke) / 70);
    const raw = WEIGHTS.ignored * ignored + WEIGHTS.quiet * quiet + WEIGHTS.pace * pace + WEIGHTS.stroke * stroke;
    return Math.round(raw);
  }
  function talkLevel(score) {
    if (score === null) return "inactive";
    if (score < 30) return "full";
    if (score <= 60) return "brief";
    return "silent";
  }
  function canSpeak(level, ctx) {
    if (ctx.strokeInProgress) return false;
    if (ctx.safety) return true;
    if (level === "silent") return ctx.asked;
    return true;
  }

  // engine/src/green.ts
  function centroidOf(polygon) {
    const n = polygon.length;
    const mean = { lat: polygon.reduce((a, p) => a + p.lat, 0) / n, lng: polygon.reduce((a, p) => a + p.lng, 0) / n };
    if (n < 3) return mean;
    const pts = polygon.map((p) => toMeters(mean, p));
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const c = a.x * b.y - b.x * a.y;
      area += c;
      cx += (a.x + b.x) * c;
      cy += (a.y + b.y) * c;
    }
    if (Math.abs(area) < 1e-6) return mean;
    return fromMeters(mean, cx / (3 * area), cy / (3 * area));
  }
  function greenDistances(player, green) {
    if (green.length < 3) return null;
    const centre = centroidOf(green);
    const hit2 = rayHits(player, centre, green);
    const middle = haversine(player, centre);
    if (middle < 1) return { front: 0, middle, back: Math.max(...green.map((p) => haversine(player, p))) };
    if (!hit2) return { front: middle, middle, back: middle };
    return { front: hit2.near, middle, back: hit2.far };
  }

  // engine/src/priors.ts
  var YARD = 0.9144;
  var SEVEN_IRON_MEAN_YD = [[0, 178], [5, 164], [10, 161], [15, 154], [20, 146], [25, 132]];
  var WITHIN_5_YD = [[0, 0.185], [15, 0.14], [25, 0.125]];
  function lerp(points, x) {
    const h = Math.min(Math.max(x, points[0][0]), points[points.length - 1][0]);
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      if (h <= x1) return y0 + (y1 - y0) * (h - x0) / (x1 - x0);
    }
    return points[points.length - 1][1];
  }
  function inverseNormal(p) {
    let lo = -8;
    let hi = 8;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (phi(mid) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function sigmaFromWithin(pWithin, tolerance) {
    return tolerance / inverseNormal((1 + pWithin) / 2);
  }
  function sevenIronSpreadYd(handicap) {
    return sigmaFromWithin(lerp(WITHIN_5_YD, handicap), 5);
  }
  function spreadPrior(handicap, clubMean) {
    const cv = sevenIronSpreadYd(handicap) / lerp(SEVEN_IRON_MEAN_YD, handicap);
    return cv * clubMean;
  }

  // engine/src/guard.ts
  var EN_UNIT = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
  var EN_TEEN = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var MS_UNIT = { kosong: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9 };
  var MS_TEEN = { sepuluh: 10, sebelas: 11 };
  var FRACTIONS = { "\xBD": " 0.5 ", "\xBC": " 0.25 ", "\xBE": " 0.75 " };
  function asciiDigits(text) {
    return text.replace(/[½¼¾]/g, (c) => FRACTIONS[c]).normalize("NFKC").replace(/\p{Nd}/gu, (c) => {
      let cp = c.codePointAt(0);
      let start = cp;
      while (/\p{Nd}/u.test(String.fromCodePoint(start - 1))) start--;
      return String((cp - start) % 10);
    });
  }
  function digitNumbers(token) {
    if (/^\d{1,3}(,\d{3})+$/.test(token)) return [Number(token.replace(/,/g, ""))];
    const parts = token.split(/[.,]/);
    if (parts.length === 2) return [Number(`${parts[0]}.${parts[1]}`)];
    return parts.map(Number);
  }
  function numbersIn(text) {
    const out = [];
    const tokens = asciiDigits(text).toLowerCase().match(/\d+(?:[.,]\d+)*|\p{L}+|[^\s\-]/gu) ?? [];
    let active = false;
    let total = 0;
    let small = 0;
    let unit = 0;
    let last = "";
    const flush = () => {
      if (active) out.push(total + small + unit);
      active = false;
      total = small = unit = 0;
      last = "";
    };
    const start = () => {
      active = true;
    };
    for (const t of tokens) {
      if (/^\d/.test(t)) {
        flush();
        out.push(...digitNumbers(t));
      } else if (t in EN_UNIT || t in MS_UNIT) {
        const v = EN_UNIT[t] ?? MS_UNIT[t];
        if (active && last !== "tens" && last !== "hundred") flush();
        start();
        unit = v;
        last = "unit";
      } else if (t in EN_TEEN || t in MS_TEEN) {
        if (active && last !== "hundred") flush();
        start();
        small += EN_TEEN[t] ?? MS_TEEN[t];
        last = "teen";
      } else if (t in EN_TENS) {
        if (active && last !== "hundred") flush();
        start();
        small += EN_TENS[t];
        last = "tens";
      } else if (t === "hundred" || t === "thousand") {
        if (!active || last === "tens") flush();
        start();
        const base = small + unit || 1;
        total += base * (t === "hundred" ? 100 : 1e3);
        small = unit = 0;
        last = "hundred";
      } else if (t === "seratus" || t === "seribu") {
        flush();
        start();
        total += t === "seratus" ? 100 : 1e3;
        last = "hundred";
      } else if (t === "puluh" && active && last === "unit") {
        small += unit * 10;
        unit = 0;
        last = "tens";
      } else if (t === "belas" && active && last === "unit") {
        small += 10 + unit;
        unit = 0;
        last = "teen";
      } else if ((t === "ratus" || t === "ribu") && active && last === "unit") {
        total += unit * (t === "ratus" ? 100 : 1e3);
        unit = 0;
        last = "hundred";
      } else if ((t === "and" || t === "dan") && active && last === "hundred") {
        continue;
      } else flush();
    }
    flush();
    return out;
  }
  function guard(text, allowed, tolerance = 0) {
    const invented = numbersIn(text).filter((n) => !allowed.some((a) => Math.abs(a - n) <= tolerance));
    return { ok: invented.length === 0, invented };
  }

  // engine/src/scoring.ts
  var key = (e) => `${e.playerId}:${e.hole}`;
  var order = (a, b) => a.ts - b.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  var same = (a, b) => JSON.stringify(a) <= JSON.stringify(b);
  function mergeEvents(...sets) {
    const byId = /* @__PURE__ */ new Map();
    for (const e of sets.flat()) {
      const have = byId.get(e.id);
      if (!have || have !== e && !same(have, e)) byId.set(e.id, have && same(have, e) ? have : e);
    }
    return [...byId.values()].sort(order);
  }
  function grouped(events) {
    const all = mergeEvents(events);
    const byId = new Map(all.map((e) => [e.id, e]));
    const hidden = /* @__PURE__ */ new Set();
    for (const e of all) {
      if (e.kind !== "correction") continue;
      for (const id of [e.supersedes, ...e.resolves ?? []]) {
        const target = id ? byId.get(id) : void 0;
        if (target && key(target) === key(e) && target.id !== e.id) hidden.add(target.id);
      }
    }
    const groups = /* @__PURE__ */ new Map();
    for (const e of all) groups.set(key(e), [...groups.get(key(e)) ?? [], e]);
    const out = /* @__PURE__ */ new Map();
    for (const [k, list] of groups) {
      const heads = list.filter((e) => !hidden.has(e.id));
      const pick = (heads.length ? heads : list).reduce((a, b) => order(a, b) >= 0 ? a : b);
      out.set(k, { list, heads: heads.length ? heads : [pick], pick });
    }
    return out;
  }
  function resolveScores(events) {
    const out = /* @__PURE__ */ new Map();
    for (const [k, g] of grouped(events)) out.set(k, { playerId: g.pick.playerId, hole: g.pick.hole, strokes: g.pick.strokes, eventId: g.pick.id, history: g.list.map((e) => e.id) });
    return out;
  }
  function conflicts(events) {
    const out = [];
    for (const g of grouped(events).values()) if (g.heads.length > 1) out.push({ playerId: g.pick.playerId, hole: g.pick.hole, heads: g.heads });
    return out;
  }
  function totals(resolved) {
    const t = /* @__PURE__ */ new Map();
    for (const r of resolved.values()) t.set(r.playerId, (t.get(r.playerId) ?? 0) + r.strokes);
    return t;
  }

  // engine/src/rng.ts
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normal(rng) {
    const u = Math.max(rng(), 1e-12);
    const v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function gamma(rng, shape) {
    if (shape < 1) return gamma(rng, shape + 1) * Math.pow(Math.max(rng(), 1e-12), 1 / shape);
    const d = shape - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    for (; ; ) {
      let x = 0;
      let v = 0;
      do {
        x = normal(rng);
        v = 1 + c * x;
      } while (v <= 0);
      v = v * v * v;
      const u = rng();
      if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  function beta(rng, a, b) {
    const x = gamma(rng, a);
    const y = gamma(rng, b);
    return x / (x + y);
  }

  // engine/src/gps.ts
  var CORRELATION_S = 5;
  var MAX_EFFECTIVE = 4;
  var GPS_FLOOR_M = 2;
  var PIN_MARKED_M = 2;
  var PIN_GUESS_M = 0;
  function effectiveFixes(fixes, intervalS) {
    if (!Number.isFinite(fixes) || !Number.isFinite(intervalS) || fixes <= 1) return 1;
    const n = Math.floor(fixes);
    const keep = Math.exp(-Math.max(0, intervalS) / CORRELATION_S);
    let shared = 1;
    for (let k = 1, r = keep; k < n; k++, r *= keep) shared += 2 * (1 - k / n) * r;
    return Math.min(MAX_EFFECTIVE, Math.max(1, n / shared));
  }
  function averagedGpsSigma(radius68, fixes, intervalS) {
    const one = radius68 * RADIUS68_TO_SIGMA;
    return Math.max(GPS_FLOOR_M, one / Math.sqrt(effectiveFixes(fixes, intervalS)));
  }
  function errorBudget(i) {
    if (i.source === "missing") return null;
    const gps = averagedGpsSigma(i.radius68, i.fixes, i.intervalS);
    const map = GEOMETRY_ERROR[i.source];
    const pin = i.pinMarked ? PIN_MARKED_M : PIN_GUESS_M;
    return { gps, map, pin, total: Math.hypot(gps, map, pin), effective: effectiveFixes(i.fixes, i.intervalS) };
  }
  function isPoorFix(radius68) {
    return radius68 > 15;
  }

  // engine/src/handicap.ts
  function courseHandicap(index, slope, rating, par) {
    if (![index, slope, rating, par].every(Number.isFinite) || index < -10 || index > 54) throw new RangeError("bad handicap input");
    return Math.round(index * slope / 113 + (rating - par));
  }
  function strokesReceived(courseHandicap2, strokeIndex) {
    if (!Number.isFinite(courseHandicap2) || !Number.isInteger(strokeIndex) || strokeIndex < 1 || strokeIndex > 18) throw new RangeError("bad handicap or stroke index");
    const h = Math.round(courseHandicap2);
    if (h < 0) return 0 - (Math.floor(-h / 18) + (strokeIndex > 18 - -h % 18 ? 1 : 0)) || 0;
    return Math.floor(h / 18) + (strokeIndex <= h % 18 ? 1 : 0);
  }
  function netDoubleBogey(card, courseHandicap2) {
    return card.par + 2 + strokesReceived(courseHandicap2, card.strokeIndex);
  }
  function stablefordPoints(card, courseHandicap2, strokes) {
    return Math.max(0, 2 + card.par + strokesReceived(courseHandicap2, card.strokeIndex) - strokes);
  }
  function summarise(cards, scores, courseHandicap2) {
    let holes = 0;
    let gross = 0;
    let adjustedGross = 0;
    let net = 0;
    let points = 0;
    let par = 0;
    for (const c of cards) {
      const s = scores.get(c.hole);
      if (s == null) continue;
      holes++;
      gross += s;
      par += c.par;
      adjustedGross += Math.min(s, netDoubleBogey(c, courseHandicap2));
      net += s - strokesReceived(courseHandicap2, c.strokeIndex);
      points += stablefordPoints(c, courseHandicap2, s);
    }
    return { holes, gross, adjustedGross, net, points, toPar: gross - par };
  }
  function matchState(cards, a, b, hcpA, hcpB) {
    let up = 0;
    let played = 0;
    for (const c of cards) {
      const x = a.get(c.hole);
      const y = b.get(c.hole);
      if (x == null || y == null) continue;
      played++;
      const nx = x - strokesReceived(hcpA, c.strokeIndex);
      const ny = y - strokesReceived(hcpB, c.strokeIndex);
      if (nx < ny) up++;
      else if (ny < nx) up--;
    }
    return { up, played };
  }

  // engine/src/strategy.ts
  var MIN_PLAYS = 8;
  var EXPLORE_MODES = ["learn", "relax", "practice"];
  function armSummary(club, arm) {
    const a = 1 + arm.wins;
    const b = 1 + arm.losses;
    const mean = a / (a + b);
    const sd = Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1)));
    return { club, plays: arm.wins + arm.losses, mean, low: Math.max(0, mean - 1.645 * sd), high: Math.min(1, mean + 1.645 * sd) };
  }
  function recordTee(arms, club, strokes, par) {
    const prev = arms[club] ?? { wins: 0, losses: 0 };
    const ok = strokes <= par;
    return { ...arms, [club]: { wins: prev.wins + (ok ? 1 : 0), losses: prev.losses + (ok ? 0 : 1) } };
  }
  function adviseTee(arms, mode, adviceAllowed, rng) {
    const options = Object.entries(arms).map(([c, a]) => armSummary(c, a)).sort((x, y) => y.mean - x.mean);
    if (!adviceAllowed || mode === "competition") return { kind: "none", reason: "blocked", options };
    const ready = options.filter((o) => o.plays >= MIN_PLAYS);
    const best = ready[0];
    if (!best) return { kind: "none", reason: "learning", options };
    if (!EXPLORE_MODES.includes(mode)) return { kind: "best", club: best.club, best: best.club, options };
    let pick = best.club;
    let top = -1;
    for (const [c, a] of Object.entries(arms)) {
      const draw = beta(rng, 1 + a.wins, 1 + a.losses);
      if (draw > top) {
        top = draw;
        pick = c;
      }
    }
    return { kind: pick === best.club ? "best" : "explore", club: pick, best: best.club, options };
  }

  // engine/src/recall.ts
  var INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
  var TOP_BOX = INTERVAL_DAYS.length - 1;
  var DAY_MS = 864e5;
  function newCard(id, question, options, answer, now) {
    if (answer < 0 || answer >= options.length) throw new Error("answer out of range");
    return { id, question, options, answer, box: 1, dueAt: now + INTERVAL_DAYS[1] * DAY_MS };
  }
  function review(card, choice, now) {
    const box = choice === card.answer ? Math.min(TOP_BOX, card.box + 1) : 1;
    return { ...card, box, dueAt: now + INTERVAL_DAYS[box] * DAY_MS };
  }
  function dueCards(cards, now, limit = 3) {
    return cards.filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt).slice(0, limit);
  }

  // engine/src/practice.ts
  var DRILLS = [
    { id: "ladder", name: "Wedge ladder", area: "approach", balls: 9, need: 6 },
    { id: "gate", name: "Start-line gate", area: "driving", balls: 10, need: 7 },
    { id: "scatter", name: "7-iron scatter", area: "approach", balls: 10, need: 6 },
    { id: "updown", name: "Up and down", area: "short_game", balls: 9, need: 4 },
    { id: "clock", name: "Clock putting", area: "putting", balls: 16, need: 14 },
    { id: "lag", name: "Lag to the circle", area: "putting", balls: 10, need: 8 }
  ];
  var TARGETS = { driving: 0.55, approach: 0.35, short_game: 0.4, putting: 32 };
  function ratios(s) {
    const rate = ([a, b]) => b > 0 ? a / b : 0;
    return {
      driving: rate(s.fairways) / TARGETS.driving,
      approach: rate(s.greens) / TARGETS.approach,
      short_game: rate(s.upDowns) / TARGETS.short_game,
      putting: TARGETS.putting / Math.max(1, s.putts)
    };
  }
  function weakest(s) {
    const r = ratios(s);
    return Object.keys(r).sort((a, b) => r[a] - r[b]);
  }
  function practicePlan(s) {
    const focus = weakest(s).slice(0, 2);
    const chosen = [...DRILLS.filter((d) => focus.includes(d.area)), ...DRILLS.filter((d) => !focus.includes(d.area))].slice(0, 3);
    const sequence = [];
    const left = chosen.map((d) => d.balls);
    while (left.some((n) => n > 0)) chosen.forEach((d, i) => {
      if (left[i] > 0) {
        sequence.push(d.id);
        left[i]--;
      }
    });
    return { focus, drills: chosen.map((d) => d.id), sequence, sessionsInDays: [1, 3, 7] };
  }
  function drillMet(drillId, hits) {
    const d = DRILLS.find((x) => x.id === drillId);
    if (!d) throw new Error(`unknown drill ${drillId}`);
    if (hits < 0 || hits > d.balls) throw new Error("hits out of range");
    return hits >= d.need;
  }

  // engine/src/simulate.ts
  var HEAD_PER_MS = 0.022;
  var TAIL_PER_MS = 0.011;
  var CROSS_PER_MS = 0.012;
  function windComponents(bearingDeg, w) {
    const toRad = (d) => d * Math.PI / 180;
    const rel = toRad(w.fromDeg - bearingDeg);
    return { head: w.speed * Math.cos(rel), cross: -w.speed * Math.sin(rel) };
  }
  function windCarry(mean, head) {
    return mean * (head >= 0 ? 1 - HEAD_PER_MS * head : 1 - TAIL_PER_MS * head);
  }
  function simulate(i, rng) {
    if (i.duringRound) throw new Error("simulator is for planning before the round");
    if (i.wind && i.wind.source !== "forecast") throw new Error("wind must come from a forecast");
    if (i.shots < 1 || i.shots > 2e3) throw new Error("shots out of range");
    if (!(i.mean > 0 && i.sdLength >= 0 && i.sdSide >= 0)) throw new Error("club numbers must be positive");
    if (i.wind && !(i.wind.speed >= 0 && i.wind.speed <= 30)) throw new Error("wind speed out of range");
    const { head, cross: cross2 } = i.wind ? windComponents(i.bearingDeg, i.wind) : { head: 0, cross: 0 };
    const carry = windCarry(i.mean, head);
    const drift2 = carry * CROSS_PER_MS * cross2;
    const landings = [];
    for (let k = 0; k < i.shots; k++)
      landings.push({ along: carry + normal(rng) * i.sdLength, side: i.aimOffset + i.sideBias + drift2 + normal(rng) * i.sdSide });
    return { carry, drift: drift2, head, cross: cross2, landings };
  }
  function landingShare(landings, test) {
    return landings.length ? landings.filter(test).length / landings.length : 0;
  }

  // engine/src/safety.ts
  var FLASH_BANG_STOP_S = 30;
  var RESUME_AFTER_MIN = 30;
  function stormKm(seconds) {
    if (!Number.isFinite(seconds)) throw new RangeError("seconds must be a number");
    return Math.max(0, seconds) * 343 / 1e3;
  }
  function lightning(secondsFlashToBang, minutesSinceThunder, sirenOn) {
    if (sirenOn) return { stop: true, waitMin: RESUME_AFTER_MIN };
    const near = secondsFlashToBang !== null && secondsFlashToBang <= FLASH_BANG_STOP_S;
    const wait = minutesSinceThunder === null ? 0 : Math.max(0, RESUME_AFTER_MIN - minutesSinceThunder);
    return { stop: near || wait > 0, waitMin: near ? RESUME_AFTER_MIN : wait };
  }
  function heatIndexC(tempC, rh) {
    const f = tempC * 9 / 5 + 32;
    const simple = 0.5 * (f + 61 + (f - 68) * 1.2 + rh * 0.094);
    if ((simple + f) / 2 < 80) return (simple - 32) * 5 / 9;
    let hi = -42.379 + 2.04901523 * f + 10.14333127 * rh - 0.22475541 * f * rh - 683783e-8 * f * f - 0.05481717 * rh * rh + 122874e-8 * f * f * rh + 85282e-8 * f * rh * rh - 199e-8 * f * f * rh * rh;
    if (rh < 13 && f >= 80 && f <= 112) hi -= (13 - rh) / 4 * Math.sqrt((17 - Math.abs(f - 95)) / 17);
    if (rh > 85 && f >= 80 && f <= 87) hi += (rh - 85) / 10 * ((87 - f) / 5);
    return (hi - 32) * 5 / 9;
  }
  function heatBand(hiC) {
    if (hiC < 26.7) return "normal";
    if (hiC < 32.2) return "caution";
    if (hiC < 39.4) return "extreme_caution";
    if (hiC < 51.7) return "danger";
    return "extreme_danger";
  }
  var KL_SUNSET_MIN = [1165, 1170, 1165, 1155, 1155, 1160, 1165, 1160, 1145, 1135, 1135, 1145];
  function holesOfDaylight(nowMin, month0, minutesPerHole) {
    const left = KL_SUNSET_MIN[(Math.trunc(month0) % 12 + 12) % 12] - nowMin;
    return Math.max(0, Math.floor(left / Math.max(1, minutesPerHole)));
  }

  // engine/src/estimate.ts
  var HANDICAP_WEIGHT = 3;
  var MIN_SD = 2.5;
  var MIN_ROUNDS = 3;
  var OVER_NET_PAR = 0.3;
  function fromHandicap(cards, courseHandicap2) {
    return cards.reduce((a, c) => a + c.par + strokesReceived(courseHandicap2, c.strokeIndex) + OVER_NET_PAR, 0);
  }
  function estimateScore(cards, courseHandicap2, recentGross) {
    const h = fromHandicap(cards, courseHandicap2);
    const n = recentGross.length;
    if (n < MIN_ROUNDS) return { expected: Math.round(h), low: Math.round(h - 7), high: Math.round(h + 7), rounds: n, basis: "handicap" };
    const m = recentGross.reduce((a, b) => a + b, 0) / n;
    const sd = Math.max(MIN_SD, Math.sqrt(recentGross.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)));
    const expected = (n * m + HANDICAP_WEIGHT * h) / (n + HANDICAP_WEIGHT);
    const half = 1.645 * Math.sqrt(sd * sd + sd * sd / n);
    return { expected: Math.round(expected), low: Math.round(expected - half), high: Math.round(expected + half), rounds: n, basis: "history" };
  }

  // engine/src/chat.ts
  var CHAT_MAX = 420;
  var CLUB = "(?:driver|\\d{1,2}[- ]?(?:iron|wood|hybrid)|(?:three|four|five|six|seven|eight|nine)[- ](?:iron|wood)|hybrid|rescue|(?:pitching|sand|gap|lob) wedge|wedge|putter|pw|sw)";
  var RULES = [
    ["distance", /\b\d+(?:\.\d+)?\s*(?:m|metres?|meters?|yards?|yds?|yd|meter|ela)\b/i],
    ["distance", /\b(?:hundred|ninety|eighty|seventy|sixty|fifty|forty|thirty|twenty|ten)\s+(?:metres?|meters?|yards?)\b/i],
    ["club", new RegExp(`\\b(?:take|hit|use|try|grab|pull|play|choose|go with|guna|cuba|ambil)\\b[^.?!]{0,24}\\b${CLUB}\\b`, "i")],
    ["club", new RegExp(`\\b(?:one|1|two|2) (?:more|less|extra) club\\b`, "i")],
    ["slope", /\b(?:plays? like|uphill|downhill|elevation|slope)\b/i],
    ["storm", /\b(?:safe|fine|okay|ok|selamat)\b[^.?!]{0,30}\b(?:lightning|thunder|storm|kilat|guruh|ribut)\b|\b(?:lightning|thunder|storm|kilat|guruh)\b[^.?!]{0,40}\b(?:safe|fine|okay|ok|selamat)\b/i],
    ["link", /https?:\/\/|www\./i]
  ];
  function chatProblem(text) {
    const t = text.trim();
    if (!t) return "empty";
    if (t.length > CHAT_MAX) return "long";
    for (const [why, re] of RULES) if (re.test(t)) return why;
    return null;
  }
  function redact(text, names = []) {
    let t = text.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[removed]").replace(/https?:\/\/\S+/gi, "[removed]").replace(/-?\d{1,3}\.\d{3,}/g, "[removed]").replace(/\+?\d(?:[\s()-]?\d){6,}/g, "[removed]");
    for (const n of names) {
      const w = n.trim();
      if (w.length < 2 || /^you$/i.test(w)) continue;
      t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), "a friend");
    }
    return t.replace(/\s+/g, " ").trim();
  }

  // engine/src/flight.ts
  var MASS = 0.04593;
  var RADIUS = 0.02134;
  var AREA = Math.PI * RADIUS * RADIUS;
  var G = 9.81;
  var AIR = 1.204;
  var RAD = Math.PI / 180;
  var MPH = 0.44704;
  var TUNNEL = { drag: 0.24, dragSpin: 0.18, lift: 0.54, liftPower: 0.4 };
  var AERO = { drag: 0.2243, dragSpin: 0.3123, lift: 0.4822, liftPower: 0.3977 };
  var SPIN_FADE = 94e-5;
  var windAt = (y) => y < 0.3 ? 0.35 : Math.min(1.35, Math.pow(y / 10, 0.14));
  function fly(l, o = {}) {
    const a = o.aero ?? AERO;
    const air = o.air ?? AIR;
    const k = 0.5 * air * AREA / MASS;
    let vx = l.speed * Math.cos(l.up * RAD) * Math.cos(l.side * RAD);
    let vy = l.speed * Math.sin(l.up * RAD);
    let vz = l.speed * Math.cos(l.up * RAD) * Math.sin(l.side * RAD);
    let w = l.spin * 2 * Math.PI / 60;
    const d = l.side * RAD, tilt = l.axis * RAD;
    const ux = -Math.sin(d) * Math.cos(tilt), uy = -Math.sin(tilt), uz = Math.cos(d) * Math.cos(tilt);
    let x = 0, y = 0, z = 0, t = 0, top = 0;
    const points = [{ t: 0, x: 0, y: 0, z: 0, v: l.speed }];
    const pull = (px, py, pz, h) => {
      const g = o.wind ? windAt(h) : 0;
      const rx = px - (o.wind ? o.wind.along * g : 0), rz = pz - (o.wind ? o.wind.across * g : 0);
      const v = Math.hypot(rx, py, rz) || 1e-6;
      const s = w * RADIUS / v;
      const cd = a.drag + a.dragSpin * s;
      const cl = a.lift * Math.pow(s, a.liftPower);
      return [
        -k * cd * v * rx + k * cl * v * (uy * rz - uz * py),
        -k * cd * v * py + k * cl * v * (uz * rx - ux * rz) - G,
        -k * cd * v * rz + k * cl * v * (ux * py - uy * rx)
      ];
    };
    const STEP = o.quick ? 0.03 : 0.01;
    const down = o.fall ?? 0;
    for (let n = 0; n < 2e3; n++) {
      const [ax, ay, az] = pull(vx, vy, vz, y);
      const [bx, by, bz] = pull(vx + ax * STEP * 0.5, vy + ay * STEP * 0.5, vz + az * STEP * 0.5, y + vy * STEP * 0.5);
      const nx = x + (vx + ax * STEP * 0.5) * STEP, ny = y + (vy + ay * STEP * 0.5) * STEP, nz = z + (vz + az * STEP * 0.5) * STEP;
      w *= 1 - SPIN_FADE * Math.hypot(vx, vy, vz) * STEP;
      vx += bx * STEP;
      vy += by * STEP;
      vz += bz * STEP;
      if (ny <= -down && vy < 0) {
        const f = (y + down) / (y - ny || 1);
        x += (nx - x) * f;
        z += (nz - z) * f;
        t += STEP * f;
        y = -down;
        break;
      }
      x = nx;
      y = ny;
      z = nz;
      t += STEP;
      top = Math.max(top, y);
      if (!o.quick && n % 5 === 4) points.push({ t, x, y, z, v: Math.hypot(vx, vy, vz) });
    }
    points.push({ t, x, y, z, v: Math.hypot(vx, vy, vz) });
    const flat = Math.hypot(vx, vz);
    const land = Math.atan2(-vy, flat) / RAD;
    const carry = x, carrySide = z, time = t;
    const roll = rollOut(Math.hypot(flat, vy), land, w * 60 / (2 * Math.PI), o.ground ?? "normal");
    const ex = flat ? vx / flat : 1, ez = flat ? vz / flat : 0;
    const HOPS = [[0.34, 0.1, 0.62], [0.56, 0.035, 0.98], [1, 0, 2.3]];
    let from = 0, since = 0;
    if (!o.quick) for (const [share, up, till] of HOPS) {
      for (let i = 1; i <= 6; i++) {
        const s = i / 6, far = roll * (from + (share - from) * (up ? s : 1 - (1 - s) ** 2));
        points.push({ t: time + since + (till - since) * s, x: carry + ex * far, y: -down + Math.min(2.4, roll * up) * 4 * s * (1 - s), z: carrySide + ez * far, v: up ? 8 * (1 - share) : 5 * (1 - s) });
      }
      from = share;
      since = till;
    }
    return { points, carry, total: carry + ex * roll, side: carrySide + ez * roll, carrySide, height: top, land, time, curve: carrySide - Math.tan(l.side * RAD) * carry };
  }
  var HARD = { soft: 0.45, normal: 1, firm: 1.7 };
  function rollOut(speed, land, spin, ground) {
    const along = speed * Math.cos(land * RAD);
    const bite = Math.max(0.12, 1 - spin / 9500);
    return Math.max(0, along * along * 0.036 * bite * HARD[ground]);
  }

  // engine/src/swing.ts
  var PURE = { face: 0, path: 0, toe: 0, low: 0, speed: 1 };
  var TOUR = {
    Driver: [[94, 1.48, 13.2, 2611, 3], [113, 1.48, 10.9, 2686, -1.3]],
    "3-wood": [[90, 1.47, 11.2, 2704, -0.9], [107, 1.48, 9.2, 3655, -2.9]],
    Hybrid: [[85, 1.45, 12.7, 4693, -3], [100, 1.46, 10.2, 4437, -3.5]],
    "5-iron": [[79, 1.42, 14.8, 5081, -1.9], [94, 1.41, 12.1, 5361, -3.7]],
    "6-iron": [[78, 1.4, 17.1, 5943, -2.3], [92, 1.38, 14.1, 6231, -4.1]],
    "7-iron": [[76, 1.37, 19, 6699, -2.3], [90, 1.33, 16.3, 7097, -4.3]],
    "8-iron": [[74, 1.35, 20.8, 7494, -3.1], [87, 1.32, 18.1, 7998, -4.5]],
    "9-iron": [[72, 1.29, 23.9, 7589, -3.1], [85, 1.28, 20.4, 8647, -4.7]],
    PW: [[70, 1.23, 25.7, 8403, -2.8], [83, 1.23, 24.2, 9304, -5]],
    SW: [[68, 1.08, 31, 8900, -3], [81, 1.08, 29.5, 9900, -5]]
  };
  function swingAt(club, head) {
    const [a, b] = TOUR[club] ?? TOUR["7-iron"];
    const f = Math.max(-0.6, Math.min(1.2, (head - a[0]) / (b[0] - a[0])));
    const mix = (i) => a[i] + (b[i] - a[i]) * f;
    const slow = Math.min(1, head / a[0]);
    return { club, head, smash: mix(1), up: mix(2), spin: mix(3) * slow, attack: mix(4), faceShare: club === "Driver" ? 0.85 : club === "3-wood" || club === "Hybrid" ? 0.8 : 0.75 };
  }
  var GEAR = (club) => club === "Driver" ? 0.7 : club === "3-wood" || club === "Hybrid" ? 0.45 : 0.12;
  function launch(s, d = PURE, right = 1) {
    const loft = s.attack + (s.up - s.attack) / s.faceShare;
    const between = Math.max(4, loft - s.attack);
    const open = d.face - d.path;
    const off = Math.hypot(d.toe, d.low);
    const lost = Math.min(0.35, off * off / 2500 + (d.low < 0 ? -d.low * 0.012 : 0));
    const tilt = Math.atan2(Math.sin(rad(open)), Math.sin(rad(between))) * 180 / Math.PI;
    const thin = Math.max(-6, Math.min(8, d.low));
    return {
      speed: s.head * d.speed * MPH * s.smash * (1 - lost),
      up: Math.max(1, s.up - thin * (thin > 0 ? 0.9 : 0.3)),
      side: d.face * s.faceShare + d.path * (1 - s.faceShare) + d.toe * right * (s.club === "Driver" ? 0.06 : 0),
      spin: Math.max(500, s.spin * d.speed * (1 + thin * 0.02)),
      axis: Math.max(-60, Math.min(60, tilt - d.toe * right * GEAR(s.club)))
    };
  }
  var rad = (x) => x * Math.PI / 180;
  var LIES = { clean: [1, 1, 0], rough: [0.93, 0.65, 1], sand: [0.9, 0.85, -1] };
  var airAt = (celsius) => AIR * 293.15 / (celsius + 273.15);
  var hit = (s, d = PURE, o = {}) => {
    const l = launch(s, d, o.right ?? 1), [speed, spin, up] = LIES[o.lie ?? "clean"];
    return fly({ ...l, speed: l.speed * speed, spin: l.spin * spin, up: Math.max(1, l.up + up) }, { ...o, air: airAt(o.temperature ?? 20) });
  };
  function speedFor(club, total, ground = "normal") {
    let lo = 25, hi = 140;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (hit(swingAt(club, mid), PURE, { ground, quick: true }).total < total) lo = mid;
      else hi = mid;
    }
    return swingAt(club, (lo + hi) / 2);
  }
  function shotTwin(club, m) {
    const swing = speedFor(club, m.mean);
    const step = 1;
    const perFace = Math.max(0.5, (hit(swing, { ...PURE, face: step }).side - hit(swing, { ...PURE, face: -step }).side) / (2 * step));
    const perSpeed = Math.max(20, (hit(swing, { ...PURE, speed: 1.05 }).total - hit(swing, { ...PURE, speed: 0.95 }).total) / 0.1);
    return { swing, usual: { ...PURE, face: m.bias / perFace }, faceSd: m.across / perFace, speedSd: Math.min(0.3, m.sd / perSpeed) };
  }
  function hitMany(t, n, o = {}, rng = seeded(11), change = {}) {
    return Array.from({ length: n }, () => {
      const face = normal(rng), speed = normal(rng);
      const f = hit(t.swing, { ...t.usual, face: (change.aim ?? t.usual.face) + face * t.faceSd * (change.face ?? 1), speed: Math.max(0.4, 1 + speed * t.speedSd * (change.speed ?? 1)) }, { ...o, quick: true });
      return { total: f.total, side: f.side };
    });
  }
  var missOf = (shots, target) => shots.reduce((a, s) => a + Math.hypot(s.total - target, s.side), 0) / Math.max(1, shots.length);
  function whatHelps(t, target, n = 200) {
    const run = (change) => missOf(hitMany(t, n, {}, seeded(23), change), target);
    const now = run({});
    const gains = [["aim", { aim: 0 }], ["face", { face: 0.75 }], ["speed", { speed: 0.75 }]].map(([fix, c]) => {
      const miss = run(c);
      return { fix, miss, gain: now - miss };
    });
    return { now, gains: gains.sort((a, b) => b.gain - a.gain) };
  }
  function shapeOf(f, side, right = 1) {
    const bend = f.curve * right / Math.max(1, f.carry) * 100;
    if (Math.abs(bend) < 1.5) return Math.abs(side) < 1.6 ? "straight" : side * right > 0 ? "push" : "pull";
    if (bend > 0) return bend > 7 ? "slice" : "fade";
    return bend < -7 ? "hook" : "draw";
  }

  // engine/src/tutor.ts
  var CAUSES = ["face_open", "face_closed", "path_right", "path_left", "toe", "heel", "thin", "heavy"];
  var HALF_LIFE_DAYS = 6;
  var DAY = 864e5;
  var fade = (s, now) => Math.pow(0.5, Math.max(0, now - s.at) / (HALF_LIFE_DAYS * DAY));
  function gamma2(k, rng) {
    if (k < 1) return gamma2(k + 1, rng) * Math.pow(Math.max(1e-12, rng()), 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (let i = 0; i < 200; i++) {
      const u = Math.max(1e-12, rng()), x = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
      const v = Math.pow(1 + c * x, 3);
      if (v > 0 && Math.log(Math.max(1e-12, rng())) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
    }
    return d;
  }
  var beta2 = (a, b, rng) => {
    const x = gamma2(a, rng), y = gamma2(b, rng);
    return x / (x + y);
  };
  function mastery(s, now) {
    if (!s) return 0.5;
    const f = fade(s, now);
    return (1 + s.right * f) / (2 + (s.right + s.wrong) * f);
  }
  function nextCause(skills, now, rng, last = null) {
    let best = CAUSES[0], low = Infinity;
    for (const c of CAUSES) {
      if (c === last) continue;
      const s = skills[c], f = s ? fade(s, now) : 0;
      const x = beta2(1 + (s?.right ?? 0) * f, 1 + (s?.wrong ?? 0) * f, rng);
      if (x < low) low = x, best = c;
    }
    return best;
  }
  function learn(skills, c, right, now) {
    const s = skills[c], f = s ? fade(s, now) : 0;
    return { ...skills, [c]: { right: (s?.right ?? 0) * f + (right ? 1 : 0), wrong: (s?.wrong ?? 0) * f + (right ? 0 : 1), at: now } };
  }
  var sizeFor = (s, now) => 1.5 - 0.9 * mastery(s, now);
  return __toCommonJS(index_exports);
})();
