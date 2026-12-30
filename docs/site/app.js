// NHR - Nahid Hasan Rayan
// app.js: the interactive simulations; every number comes from the bundled engine (window.MyCaddyEngine)
(() => {
  "use strict";
  const E = window.MyCaddyEngine;
  const C = window.MyCaddyCourse;
  const $ = (id) => document.getElementById(id);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const COL = () => ({ ink: css("--ink"), muted: css("--muted"), accent: css("--accent"), coral: css("--coral"), water: css("--water"), sand: css("--sand"), green: css("--green"), fairway: css("--fairway"), rough: css("--rough"), line: css("--line"), surface: css("--surface") });
  const fmt = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : "-");
  const pct = (x) => `${Math.round(x * 100)}%`;
  const bindRange = (id, unit, cb) => {
    const el = $(id);
    const out = $(`${id}-v`);
    const show = () => { if (out) out.textContent = `${el.value}${unit}`; cb(); };
    el.addEventListener("input", show);
    return show;
  };
  // NHR: sharp canvases on high-density screens
  const ctx2d = (cv) => {
    const r = window.devicePixelRatio || 1;
    const w = cv.width;
    const h = cv.height;
    if (!cv.dataset.scaled) {
      cv.style.width = "100%";
      cv.style.aspectRatio = `${w} / ${h}`;
      cv.width = w * r;
      cv.height = h * r;
      cv.dataset.scaled = "1";
      cv.dataset.w = w;
      cv.dataset.h = h;
    }
    const g = cv.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0);
    return { g, w: +cv.dataset.w, h: +cv.dataset.h };
  };
  const visible = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id))));
  document.querySelectorAll("section.sim").forEach((s) => io.observe(s));

  // ---------- 1. rules gate ----------
  (function gate() {
    const sel = $("gate-mode");
    E.MODES.forEach((m) => sel.add(new Option(m[0].toUpperCase() + m.slice(1), m)));
    const label = { yes: "Yes", request: "On request", no: "No", before_round: "Before round", prior_rounds: "Prior rounds" };
    const render = () => {
      const mode = sel.value;
      const flags = { distanceAllowed: !$("gate-banned").checked };
      const asked = $("gate-asked").checked;
      let html = '<div class="gh">Message</div><div class="gh">Level</div><div class="gh">Reaches the golfer</div>';
      for (const t of E.MESSAGE_TYPES) {
        const lv = E.levelFor(t, mode, flags);
        const ok = E.isAllowed(t, mode, flags, { requested: asked });
        html += `<div>${t.replace(/_/g, " ")}</div><div class="lv ${lv}">${label[lv]}</div><div class="${ok ? "ok" : "no"}">${ok ? "Shown" : "Blocked"}</div>`;
      }
      $("gate-grid").innerHTML = html;
      $("gate-explain").textContent = mode === "competition"
        ? flags.distanceAllowed ? "Competition: distances stay, because Rule 4.3a allows distance and direction information. Club advice, risk and insights are blocked. Safety and scoring always get through." : "Devices banned by Local Rule (Model Local Rule G-5): the caddy becomes a scorecard. Only safety alerts and scoring remain."
        : mode === "relax" ? "Relax: the caddy stays quiet and answers only when asked." : "Practice-style modes allow advice. A handicap round or the organiser's lock switches the gate to Competition automatically.";
    };
    sel.addEventListener("change", render);
    $("gate-banned").addEventListener("change", () => { if ($("gate-banned").checked) sel.value = "competition"; render(); });
    $("gate-asked").addEventListener("change", render);
    render();
  })();

  // ---------- 2. give or take ----------
  (function margin() {
    const cv = $("m-canvas");
    let rng = E.seeded(11);
    let t = 0;
    let fixes = [];
    let walkErr = { x: 0, y: 0 };
    const update = () => draw();
    const sR = bindRange("m-r", " m", update);
    const sI = bindRange("m-i", " s", update);
    $("m-src").addEventListener("change", update);
    $("m-reset").addEventListener("click", () => { fixes = []; t = 0; rng = E.seeded(Math.floor(Math.random() * 1e6)); });
    sR(); sI();
    // NHR: correlated error, like a real phone: the error wanders slowly instead of jumping each second
    const tick = () => {
      const r68 = +$("m-r").value;
      const s = r68 * E.RADIUS68_TO_SIGMA;
      const keep = Math.exp(-(+$("m-i").value) / E.CORRELATION_S);
      const fresh = Math.sqrt(1 - keep * keep);
      walkErr = { x: walkErr.x * keep + fresh * s * E.normal(rng), y: walkErr.y * keep + fresh * s * E.normal(rng) };
      fixes.push({ ...walkErr });
      if (fixes.length > 10) fixes.shift();
      t++;
    };
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const r68 = +$("m-r").value;
      const n = fixes.length;
      const b = E.errorBudget({ radius68: r68, fixes: Math.max(1, n), intervalS: +$("m-i").value, source: $("m-src").value, pinMarked: false });
      g.fillStyle = c.rough; g.fillRect(0, 0, w, h);
      const k = Math.min(w, h) / 2 / 40;
      const cx = w / 2, cy = h / 2;
      g.strokeStyle = c.line; g.lineWidth = 1;
      for (let r = 10; r <= 40; r += 10) { g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = c.muted;
      fixes.forEach((f, i) => { g.globalAlpha = 0.25 + (0.75 * (i + 1)) / n; g.beginPath(); g.arc(cx + f.x * k, cy - f.y * k, 4, 0, Math.PI * 2); g.fill(); });
      g.globalAlpha = 1;
      if (n) {
        const ax = fixes.reduce((a, f) => a + f.x, 0) / n;
        const ay = fixes.reduce((a, f) => a + f.y, 0) / n;
        g.fillStyle = c.coral; g.globalAlpha = 0.18; g.beginPath(); g.arc(cx + ax * k, cy - ay * k, b.total * k, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1; g.strokeStyle = c.coral; g.lineWidth = 2; g.stroke();
        g.fillStyle = c.accent; g.beginPath(); g.arc(cx + ax * k, cy - ay * k, 7, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = c.ink; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.moveTo(cx, cy - 8); g.lineTo(cx, cy + 8); g.stroke();
      g.fillStyle = c.muted; g.font = "12px system-ui"; g.fillText("rings every 10 m", 10, h - 10);
      $("m-total").textContent = `±${fmt(b.total)}`;
      $("m-fixes").textContent = n;
      $("m-eff").textContent = fmt(b.effective, 1);
      $("m-gps").textContent = `${fmt(b.gps, 1)} m`;
      $("m-map").textContent = `${fmt(b.map, 1)} m`;
      $("m-poor").textContent = E.isPoorFix(r68) ? "Yes, say so and widen" : "No";
    };
    setInterval(() => { if (visible.has("margin")) { tick(); draw(); } }, 600);
    draw();
  })();

  // ---------- 3. hazard risk ----------
  (function risk() {
    const cv = $("r-canvas");
    let rng = E.seeded(5);
    let hits = 0, total = 0, dots = [];
    function reset() { hits = 0; total = 0; dots = []; }
    const ids = [["r-mu", " m"], ["r-sd", " m"], ["r-gps", " m"], ["r-near", " m"], ["r-far", " m"]];
    ids.forEach(([id, u]) => bindRange(id, u, () => { if (+$("r-far").value <= +$("r-near").value) $("r-far").value = +$("r-near").value + 5; reset(); draw(); })());
    function params() {
      const mu = +$("r-mu").value, sd = +$("r-sd").value, gps = +$("r-gps").value;
      const s = E.sigma(sd, gps, E.GEOMETRY_ERROR.community);
      return { mu, s, near: +$("r-near").value, far: +$("r-far").value };
    };
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const { mu, s, near, far } = params();
      const lo = 60, hi = 280;
      const X = (d) => 20 + ((d - lo) / (hi - lo)) * (w - 40);
      g.fillStyle = c.surface; g.fillRect(0, 0, w, h);
      g.fillStyle = c.water; g.globalAlpha = 0.35; g.fillRect(X(near), 20, X(far) - X(near), h - 60); g.globalAlpha = 1;
      g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath();
      const peak = 1 / (s * Math.sqrt(2 * Math.PI));
      for (let d = lo; d <= hi; d += 1) {
        const y = Math.exp(-0.5 * ((d - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
        const py = h - 40 - (y / peak) * (h - 90);
        d === lo ? g.moveTo(X(d), py) : g.lineTo(X(d), py);
      }
      g.stroke();
      dots.forEach((d) => { g.fillStyle = d.hit ? c.coral : c.muted; g.globalAlpha = 0.55; g.beginPath(); g.arc(X(d.v), h - 30 - d.j, 2.2, 0, Math.PI * 2); g.fill(); });
      g.globalAlpha = 1;
      g.fillStyle = c.muted; g.font = "12px system-ui";
      for (let d = 80; d <= 260; d += 40) g.fillText(`${d} m`, X(d) - 12, h - 6);
      g.fillStyle = c.ink; g.fillText("water", X(near) + 4, 34);
      const p = E.pHazard(near, far, mu, s);
      $("r-p").textContent = pct(p);
      $("r-mc").textContent = total ? pct(hits / total) : "-";
      $("r-n").textContent = `Monte Carlo, ${total} balls`;
      const bd = E.band(p);
      $("r-band").textContent = `${bd} risk`;
      $("r-band").className = `band ${bd}`;
    };
    setInterval(() => {
      if (!visible.has("risk") || total >= 4000) return;
      const { mu, s, near, far } = params();
      for (let i = 0; i < 40; i++) {
        const v = mu + s * E.normal(rng);
        const hit = v >= near && v <= far;
        hits += hit ? 1 : 0; total++;
        if (dots.length < 600) dots.push({ v, hit, j: Math.random() * 30 });
      }
      draw();
    }, 120);
    draw();
  })();

  // ---------- 4. club twin ----------
  (function twin() {
    const cv = $("t-canvas");
    let rng = E.seeded(21);
    let shots = [];
    let path = [];
    const prior = () => ({ mean: +$("t-said").value, sd: +$("t-said").value * 0.18, strength: 5 });
    const tw = () => E.twinClub(shots, prior());
    const hit = (n) => { for (let i = 0; i < n; i++) { shots.push(+$("t-true").value + 9 * E.normal(rng)); path.push(tw().mean); } draw(); };
    const reset = () => { shots = []; path = []; rng = E.seeded(Math.floor(Math.random() * 1e6)); draw(); };
    bindRange("t-said", " m", reset)();
    bindRange("t-true", " m", reset)();
    $("t-one").addEventListener("click", () => hit(1));
    $("t-ten").addEventListener("click", () => hit(10));
    $("t-reset").addEventListener("click", reset);
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const said = +$("t-said").value, truth = +$("t-true").value;
      const lo = Math.min(said, truth) - 25, hi = Math.max(said, truth) + 25;
      const N = Math.max(40, shots.length);
      const X = (i) => 40 + (i / N) * (w - 60);
      const Y = (d) => h - 30 - ((d - lo) / (hi - lo)) * (h - 60);
      g.fillStyle = c.surface; g.fillRect(0, 0, w, h);
      g.setLineDash([6, 5]); g.strokeStyle = c.coral; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(X(0), Y(said)); g.lineTo(X(N), Y(said)); g.stroke();
      g.strokeStyle = c.accent; g.beginPath(); g.moveTo(X(0), Y(truth)); g.lineTo(X(N), Y(truth)); g.stroke(); g.setLineDash([]);
      g.fillStyle = c.muted; shots.forEach((s, i) => { g.globalAlpha = 0.5; g.beginPath(); g.arc(X(i + 1), Y(s), 3, 0, Math.PI * 2); g.fill(); });
      g.globalAlpha = 1; g.strokeStyle = c.ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(said)); path.forEach((m, i) => g.lineTo(X(i + 1), Y(m))); g.stroke();
      g.font = "12px system-ui"; g.fillStyle = c.coral; g.fillText("what the golfer says", X(N) - 130, Y(said) - 6);
      g.fillStyle = c.accent; g.fillText("true distance", X(N) - 90, Y(truth) + 16);
      g.fillStyle = c.muted; g.fillText("shots logged", w - 90, h - 8);
      const t = tw();
      $("t-mean").textContent = fmt(t.mean);
      $("t-n").textContent = t.count;
      $("t-err").textContent = `${fmt(Math.abs(t.mean - truth), 1)} m`;
      $("t-sd").textContent = `${fmt(t.sd, 1)} m`;
      $("t-q").textContent = t.quality === "starter" ? "Estimate" : t.quality === "learning" ? "Learning" : "Reliable";
    }
    draw();
  })();

  // ---------- 5. tee learner ----------
  (function bandit() {
    const cv = $("b-canvas");
    const TRUE = { Driver: 0.35, "3-wood": 0.45, Hybrid: 0.38 };
    const CLUBS = Object.keys(TRUE);
    let arms, rng, plays, picks;
    const reset = () => { arms = {}; CLUBS.forEach((k) => (arms[k] = { wins: 0, losses: 0 })); rng = E.seeded(Math.floor(Math.random() * 1e6)); plays = 0; picks = { Driver: 0, "3-wood": 0, Hybrid: 0 }; draw(); };
    const betaPdf = (x, a, b) => {
      const lg = (z) => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = z, t = z + 5.5; t -= (z + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log((2.5066282746310005 * s) / z); };
      return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - (lg(a) + lg(b) - lg(a + b)));
    };
    const one = () => {
      const adv = E.adviseTee(arms, $("b-mode").value, true, rng);
      // NHR: the golfer follows advice when there is some; with none yet they hit their habit, the Driver (80% of the time)
      const club = adv.kind === "none" ? (rng() < 0.8 ? "Driver" : CLUBS[1 + Math.floor(rng() * 2)]) : adv.club;
      const par = 4;
      const strokes = rng() < TRUE[club] ? 4 : 5;
      arms = E.recordTee(arms, club, strokes, par);
      picks[club]++; plays++;
      return adv;
    };
    let last = null;
    $("b-run").addEventListener("click", () => { for (let i = 0; i < 20; i++) last = one(); draw(); });
    $("b-reset").addEventListener("click", () => { last = null; reset(); });
    $("b-mode").addEventListener("change", () => { last = null; reset(); });
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const col = { Driver: c.ink, "3-wood": c.accent, Hybrid: c.coral };
      g.fillStyle = c.surface; g.fillRect(0, 0, w, h);
      const X = (x) => 30 + x * (w - 50);
      let top = 0;
      const curves = CLUBS.map((k) => { const a = 1 + arms[k].wins, b = 1 + arms[k].losses; const ys = []; for (let i = 1; i < 100; i++) { const y = betaPdf(i / 100, a, b); ys.push(y); top = Math.max(top, y); } return { k, ys }; });
      curves.forEach(({ k, ys }) => { g.strokeStyle = col[k]; g.lineWidth = 2.5; g.beginPath(); ys.forEach((y, i) => { const px = X((i + 1) / 100), py = h - 30 - (y / top) * (h - 60); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); });
      CLUBS.forEach((k) => { g.setLineDash([4, 4]); g.strokeStyle = col[k]; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(X(TRUE[k]), 20); g.lineTo(X(TRUE[k]), h - 30); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; });
      g.fillStyle = c.muted; g.font = "12px system-ui";
      [0, 0.25, 0.5, 0.75, 1].forEach((x) => g.fillText(pct(x), X(x) - 10, h - 10));
      g.fillText("chance of par or better", w - 160, 16);
      $("b-table").innerHTML = `<tr><td>Holes played</td><td>${plays}</td></tr>` + CLUBS.map((k) => { const s = E.armSummary(k, arms[k]); return `<tr><td><span class="sw" style="background:${col[k]}"></span>${k}</td><td>${s.plays} plays, ${pct(s.mean)}</td></tr>`; }).join("");
      $("b-say").textContent = !last ? "Press play." : last.kind === "none" ? "Still learning: no club has 8 plays yet, so the caddy says nothing." : last.kind === "explore" ? `Learn mode: trying ${last.club} to learn more. ${last.best} is the most proven so far.` : `Your most proven club here: ${last.club}.`;
    }
    reset();
  })();

  // ---------- 6. talk level ----------
  (function load() {
    const render = () => {
      const comp = $("l-comp").checked;
      const score = E.loadScore({ ignoredRecent: +$("l-ign").value, quietRequests: +$("l-q").value, recentHoles: +$("l-h").value, secsSinceStroke: +$("l-s").value, gateBlocksMessages: comp });
      const lv = E.talkLevel(score);
      const bar = $("l-bar");
      bar.style.width = `${score ?? 0}%`;
      bar.className = lv;
      $("l-say").textContent = lv === "inactive" ? "Competition: the gate already blocks advice, so the load score is switched off." : `Load ${score} of 100: ${lv === "full" ? "full answers with reasons" : lv === "brief" ? "one number first, reasons only on request" : "silent unless asked; safety still sounds"}.`;
    };
    [["l-ign", ""], ["l-q", ""], ["l-h", ""], ["l-s", " s"]].forEach(([id, u]) => bindRange(id, u, render)());
    $("l-comp").addEventListener("change", render);
    render();
  })();

  // ---------- 7. demo walk ----------
  (function walk() {
    const cv = $("w-canvas");
    const hole = C.holes.find((h) => h.n === 1);
    const L = hole.line;
    const seg = L.slice(1).map((p, i) => E.haversine(L[i], p));
    const len = seg.reduce((a, b) => a + b, 0);
    const green = E.centroidOf(hole.green);
    let steps = 0, auto = null;
    const STRIDE = 0.7;
    const at = (m) => { let left = Math.max(0, Math.min(len + 20, m)); for (let i = 0; i < seg.length; i++) { if (left <= seg[i] || i === seg.length - 1) { const v = E.toMeters(L[i], L[i + 1]); const k = Math.min(left, seg[i] + 30) / seg[i]; return E.fromMeters(L[i], v.x * k, v.y * k); } left -= seg[i]; } return L[L.length - 1]; };
    const origin = L[0];
    const g0 = E.toMeters(origin, green);
    const ang = Math.atan2(g0.x, g0.y);
    const fwd = (p) => { const m = E.toMeters(origin, p); return { x: m.x * Math.cos(ang) - m.y * Math.sin(ang), y: m.x * Math.sin(ang) + m.y * Math.cos(ang) }; };
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const space = +$("w-space").value;
      const scale = space ? len / space : 1;
      const on = Math.min(len, steps * STRIDE * scale);
      const me = at(on);
      const pts = { line: L.map(fwd), green: hole.green.map(fwd), hz: hole.hazards.map((z) => ({ t: z.type, p: z.polygon.map(fwd) })) };
      const all = [...pts.line, ...pts.green];
      const x0 = Math.min(...all.map((q) => q.x)) - 30, x1 = Math.max(...all.map((q) => q.x)) + 30, y0 = Math.min(...all.map((q) => q.y)) - 20, y1 = Math.max(...all.map((q) => q.y)) + 20;
      const k = Math.min((w * 0.62) / (x1 - x0), (h - 20) / (y1 - y0));
      const ox = (w * 0.62 - (x1 - x0) * k) / 2;
      const X = (x) => ox + (x - x0) * k, Y = (y) => 10 + (y1 - y) * k;
      g.fillStyle = c.rough; g.fillRect(0, 0, w, h);
      g.strokeStyle = c.fairway; g.lineWidth = 26 * k > 10 ? 26 * k : 10; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); pts.line.forEach((q, i) => (i ? g.lineTo(X(q.x), Y(q.y)) : g.moveTo(X(q.x), Y(q.y)))); g.stroke();
      const poly = (p, fill) => { g.fillStyle = fill; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(X(q.x), Y(q.y)) : g.moveTo(X(q.x), Y(q.y)))); g.closePath(); g.fill(); };
      pts.hz.filter((z) => z.t === "water").forEach((z) => poly(z.p, c.water));
      poly(pts.green, c.green);
      pts.hz.filter((z) => z.t === "bunker").forEach((z) => poly(z.p, c.sand));
      const m = fwd(me), gr = fwd(green);
      g.strokeStyle = c.ink; g.lineWidth = 1.5; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(X(m.x), Y(m.y)); g.lineTo(X(gr.x), Y(gr.y)); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = c.accent; g.strokeStyle = c.surface; g.lineWidth = 3; g.beginPath(); g.arc(X(m.x), Y(m.y), 8, 0, Math.PI * 2); g.fill(); g.stroke();
      // NHR: the classroom on the right, with the golfer's real steps
      const rx = w * 0.68, rw = w * 0.28, ry = 30, rh = h - 70;
      g.strokeStyle = c.ink; g.lineWidth = 2; g.strokeRect(rx, ry, rw, rh);
      g.fillStyle = c.muted; g.font = "12px system-ui"; g.fillText(space ? `room, ${space} m` : "real size", rx, ry - 8);
      const realM = steps * STRIDE;
      const frac = space ? Math.min(1, realM / space) : Math.min(1, on / len);
      g.fillStyle = c.accent; g.beginPath(); g.arc(rx + rw / 2, ry + rh - 12 - frac * (rh - 24), 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = c.muted; g.fillText("front", rx + rw / 2 - 14, ry + 16); g.fillText("door", rx + rw / 2 - 12, ry + rh + 16);
      $("w-pin").textContent = fmt(E.haversine(me, green));
      $("w-steps").textContent = steps;
      $("w-on").textContent = `${fmt(on)} m`;
      $("w-scale").textContent = `${fmt(STRIDE * scale)} m`;
    };
    // NHR: the walk ends at the green, and so do the steps
    const there = () => { const space = +$("w-space").value; return steps * STRIDE * (space ? len / space : 1) >= len; };
    const step = () => { if (!there()) { steps++; draw(); } };
    const rest = () => { clearInterval(auto); auto = null; $("w-auto").textContent = "Auto walk"; };
    $("w-step").addEventListener("click", step);
    $("w-back").addEventListener("click", () => { steps = Math.max(0, steps - 1); draw(); });
    $("w-reset").addEventListener("click", () => { steps = 0; draw(); });
    $("w-space").addEventListener("change", () => { steps = 0; draw(); });
    $("w-auto").addEventListener("click", () => { if (auto) rest(); else { if (there()) steps = 0; auto = setInterval(() => { step(); if (there()) rest(); }, 700); $("w-auto").textContent = "Stop"; } });
    draw();
  })();

  // ---------- 8. group relay ----------
  (function lobby() {
    const cv = $("x-canvas");
    const N = 4;
    let phones, relay, up, online, log, flying, seq;
    const reset = () => { phones = Array.from({ length: N }, () => new Set()); relay = new Set(); up = true; online = [true, true, true, true]; log = []; flying = []; seq = 0; say("Organiser opened a lobby. Three players were let in."); draw(); };
    const say = (t) => { log.unshift(t); log = log.slice(0, 7); };
    // NHR: a phone sends its own events; the relay forwards to everyone online; offline phones keep theirs and resend later
    const send = (from, ids) => {
      if (!up || !online[from]) return;
      ids.forEach((id) => { relay.add(id); flying.push({ from, to: -1, id, t: 0 }); });
      for (let p = 0; p < N; p++) if (p !== from && online[p]) ids.forEach((id) => flying.push({ from: -1, to: p, id, t: -0.5 }));
    };
    $("x-score").addEventListener("click", () => { seq++; for (let p = 0; p < N; p++) { const id = `h${seq}p${p}`; phones[p].add(id); send(p, [id]); } say(`Hole ${seq}: every phone saved its score first, then sent it.`); });
    $("x-drop").addEventListener("click", () => { online[2] = false; say("Phone 3 lost signal. It keeps scoring on the phone."); });
    $("x-back").addEventListener("click", () => {
      online[2] = true;
      if (!up) return say("Phone 3 is back but the relay is down. It keeps trying.");
      send(2, [...phones[2]]);
      const missing = [...relay].filter((id) => !phones[2].has(id));
      missing.forEach((id) => flying.push({ from: -1, to: 2, id, t: -0.5 }));
      say(`Phone 3 rejoined, resent ${phones[2].size} events, and received ${missing.length} it missed.`);
    });
    $("x-restart").addEventListener("click", () => {
      relay = new Set(); up = false; say("The relay restarted and forgot everything (free hosts do this).");
      setTimeout(() => {
        up = true;
        send(0, [...phones[0]]);
        say("The organiser rebuilt the lobby from its own copy.");
        for (let p = 1; p < N; p++) if (online[p]) send(p, [...phones[p]]);
        const all = new Set(phones.flatMap((s) => [...s]));
        for (let p = 0; p < N; p++) if (online[p]) all.forEach((id) => { if (!phones[p].has(id)) flying.push({ from: -1, to: p, id, t: -0.5 }); });
        say("Players rejoined and resent. Repeats are dropped by id.");
      }, 1400);
    });
    $("x-reset").addEventListener("click", reset);
    function draw() {
      const { g, w, h } = ctx2d(cv);
      const c = COL();
      const R = { x: w / 2, y: 60 };
      const P = (i) => ({ x: 70 + i * ((w - 140) / (N - 1)), y: h - 70 });
      g.fillStyle = c.surface; g.fillRect(0, 0, w, h);
      for (let i = 0; i < N; i++) { const p = P(i); g.strokeStyle = online[i] && up ? c.line : c.coral; g.setLineDash(online[i] && up ? [] : [5, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(R.x, R.y + 26); g.lineTo(p.x, p.y - 34); g.stroke(); g.setLineDash([]); }
      g.fillStyle = up ? c.ink : c.coral; g.beginPath(); g.roundRect(R.x - 60, R.y - 24, 120, 50, 10); g.fill();
      g.fillStyle = c.surface; g.font = "600 13px system-ui"; g.textAlign = "center"; g.fillText(up ? "relay" : "restarting", R.x, R.y - 2); g.font = "12px system-ui"; g.fillText(`${relay.size} events in memory`, R.x, R.y + 15);
      flying.forEach((f) => {
        if (f.t < 0) return;
        const a = f.from >= 0 ? P(f.from) : R, b = f.to >= 0 ? P(f.to) : R;
        const x = a.x + (b.x - a.x) * f.t, y = (a.y + (f.from >= 0 ? -34 : 26)) + ((b.y + (f.to >= 0 ? -34 : 26)) - (a.y + (f.from >= 0 ? -34 : 26))) * f.t;
        g.fillStyle = c.accent; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
      });
      for (let i = 0; i < N; i++) {
        const p = P(i);
        g.fillStyle = online[i] ? c.accent : c.muted; g.beginPath(); g.roundRect(p.x - 32, p.y - 34, 64, 74, 10); g.fill();
        g.fillStyle = c.surface; g.font = "600 13px system-ui"; g.fillText(i === 0 ? "organiser" : `phone ${i + 1}`, p.x, p.y - 12);
        g.font = "700 22px system-ui"; g.fillText(String(phones[i].size), p.x, p.y + 16); g.font = "11px system-ui"; g.fillText("events", p.x, p.y + 32);
      }
      g.textAlign = "left";
      const all = new Set(phones.flatMap((s) => [...s]));
      const settled = flying.length === 0;
      const lost = settled ? [...all].filter((id) => online.every((o, p) => !o || phones[p].has(id)) === false).length : 0;
      $("x-lost").textContent = String(lost);
      $("x-log").innerHTML = log.map((l) => `<li>${l}</li>`).join("");
    }
    setInterval(() => {
      if (!visible.has("lobby")) return;
      flying.forEach((f) => (f.t += 0.08));
      flying.filter((f) => f.t >= 1 && f.to >= 0).forEach((f) => phones[f.to].add(f.id));
      flying = flying.filter((f) => f.t < 1);
      draw();
    }, 40);
    reset();
  })();
})();
