// NHR - Nahid Hasan Rayan
// TracerView.tsx: the shot as television shows it: from behind the golfer, with a tracer, a shadow, bounces and live numbers.
// NHR: every place on the picture is worked out by perspective before the ball leaves; the phone's drawing thread then plays it, so nothing is computed while it moves
import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { Flight, FlightPoint, Rest } from "../engine";
import { useMayPlay } from "../ui/motion";
import { Num, T, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { show } from "../core/settings";
import type { Place } from "../core/rehearse";
import { FAIRWAY_M } from "../core/shot";

const W = 380;
const H = 330;
// NHR: the camera: metres behind the ball, above the grass and to its right, turned so that the flag is in the middle
const BACK = 15;
const EYE = 4.6;
const ASIDE = 2.7;
const TEE_Y = H - 30;
const BALL = 15;
// NHR: one second of flight takes this long on screen; half speed doubles it
const PACE_MS = 520;

// NHR: over a real hole the camera flies higher, like a drone, so that water and sand can be seen
const DRONE = { back: 30, eye: 13, aside: 5 };
const NEAR = { back: BACK, eye: EYE, aside: ASIDE };
type Lens = typeof NEAR;

interface Spot {
  x: number;
  y: number;
  k: number;
}
// NHR: puts a place on the course onto the picture; zoom is chosen so that the whole shot fits
function camera(shots: Flight[], target: number, L: Lens) {
  const yaw = Math.atan2(-L.aside, target + L.back), cos = Math.cos(yaw), sin = Math.sin(yaw);
  // NHR: how far in front of the camera, and how far to its right
  const see = (x: number, z: number): [number, number] => { const a = x + L.back, b = z - L.aside; return [Math.max(1.5, a * cos + b * sin), b * cos - a * sin]; };
  let zoom = 700;
  for (const f of shots) for (const q of f.points) {
    const [d, z] = see(q.x, q.z);
    // NHR: height of the picture at a zoom: the tee stays at the bottom, so the horizon moves
    const need = (TEE_Y - 74) / (L.eye / L.back + Math.max(0, (q.y - L.eye) / d));
    zoom = Math.min(zoom, need, q.x > 20 ? (W / 2 - 18) / Math.max(0.01, Math.abs(z) / d) : zoom);
  }
  const horizon = TEE_Y - (L.eye / L.back) * zoom;
  const at = (x: number, y: number, z: number): Spot => {
    const [d, r] = see(x, z);
    return { x: W / 2 + (r / d) * zoom, y: horizon + ((L.eye - y) / d) * zoom, k: L.back / d };
  };
  return { at, horizon, zoom };
}

// NHR: clouds: across, down as a share of the sky, width, height, and how solid
const CLOUDS = [[70, 0.5, 46, 5, 0.3], [104, 0.47, 34, 7, 0.26], [44, 0.53, 26, 4, 0.22], [236, 0.34, 40, 4.5, 0.2], [268, 0.31, 28, 6, 0.2], [330, 0.56, 36, 4, 0.28], [160, 0.7, 52, 3, 0.22]];
// NHR: the crowns of four kinds of trees, in shares of their height: across, up, width, height
const LEAVES = [
  [[0, 0.6, 0.33, 0.33], [-0.17, 0.5, 0.2, 0.2], [0.18, 0.53, 0.21, 0.22], [0.02, 0.8, 0.2, 0.19]],
  [[0, 0.55, 0.24, 0.42], [0.09, 0.44, 0.19, 0.27], [-0.07, 0.72, 0.15, 0.25]],
  [[-0.1, 0.62, 0.28, 0.26], [0.16, 0.6, 0.27, 0.24], [0.03, 0.78, 0.23, 0.2], [0.02, 0.48, 0.3, 0.18]],
  [[0, 0.7, 0.36, 0.2], [-0.2, 0.6, 0.2, 0.14], [0.21, 0.62, 0.2, 0.14], [0.03, 0.83, 0.22, 0.14]],
];
// NHR: grass near the camera; the same every time
const TUFTS = Array.from({ length: 80 }, (_, i) => [1 + ((i * 7.3) % 26), ((i * 5.17) % 24) - 12]);

// NHR: a ribbon along a line, wide where it is near and thin where it is far
function ribbon(q: Spot[], size: number): string {
  if (q.length < 2) return "";
  const side = (s: 1 | -1) => q.map((b, i) => {
    const a = q[Math.max(0, i - 1)]!, c = q[Math.min(q.length - 1, i + 1)]!, l = Math.hypot(c.x - a.x, c.y - a.y) || 1, half = (Math.max(0.28, Math.sqrt(b.k)) * size * s) / 2;
    return `${(b.x - ((c.y - a.y) / l) * half).toFixed(1)} ${(b.y + ((c.x - a.x) / l) * half).toFixed(1)}`;
  });
  return `M${side(1).join("L")}L${side(-1).reverse().join("L")}Z`;
}

// NHR: cuts away the part of a shape that lies behind the camera
function inFront(pts: [number, number][], near: number): [number, number][] {
  const out: [number, number][] = [];
  pts.forEach((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length]!, ia = a[0] > near, ib = b[0] > near;
    if (ia !== ib) { const f = (near - a[0]) / (b[0] - a[0]); out.push([near, a[1] + (b[1] - a[1]) * f]); }
    if (ib) out.push(b);
  });
  return out;
}
// NHR: the fairway as a band along the centre line, in short pieces, each mown the other way
function band(line: [number, number][], half: number): [number, number][][] {
  const fine: [number, number][] = [];
  for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); for (let k = i === 1 ? 0 : 1; k <= n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const edge = fine.map((q, i) => { const a = fine[Math.max(0, i - 1)]!, b = fine[Math.min(fine.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const w = half * (0.88 + 0.12 * Math.sin(i * 1.3)); return { l: [q[0] - (-(b[1] - a[1]) / l) * w, q[1] - ((b[0] - a[0]) / l) * w] as [number, number], r: [q[0] + (-(b[1] - a[1]) / l) * w, q[1] + ((b[0] - a[0]) / l) * w] as [number, number] }; });
  return edge.slice(1).map((e, i) => [edge[i]!.l, edge[i]!.r, e.r, e.l]);
}

// NHR: moments for the drawing thread: close together where the ball turns quickly, never two at the same time
function moments(pts: FlightPoint[]): FlightPoint[] {
  const land = pts.findIndex((q, i) => i > 3 && q.y <= 0.001);
  const air = land > 0 ? pts.slice(0, land + 1) : pts, rest = land > 0 ? pts.slice(land + 1) : [];
  const step = Math.max(1, Math.floor(air.length / 30));
  // NHR: seen from behind, most of the movement on the picture is in the first second
  return [...air.filter((_, i) => i < 8 || i % step === 0 || i === air.length - 1), ...rest];
}

// NHR: where the centre line is at a distance ahead, so that trees stand beside the hole and not on it
function middleAt(line: [number, number][], x: number): number {
  for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
  return line[line.length - 1]?.[1] ?? 0;
}

const Live = memo(function Live({ flight, units, go, pace }: { flight: Flight; units: "m" | "yd"; go: number; pace: number }) {
  const end = flight.points[flight.points.length - 1]!.t;
  const [t, setT] = useState(end);
  useEffect(() => {
    if (!go) return setT(end);
    const from = Date.now();
    setT(0);
    // NHR: ten times a second is enough to read, and leaves the phone alone in between
    const id = setInterval(() => {
      const now = ((Date.now() - from) / pace);
      setT(Math.min(end, now));
      if (now >= end) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [flight, go, pace]);
  const i = Math.max(1, flight.points.findIndex((q) => q.t >= t - 1e-6));
  const a = flight.points[i - 1]!, b = flight.points[i]!, s = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)));
  const mix = (k: "x" | "y" | "z" | "v") => a[k] + (b[k] - a[k]) * s;
  const done = t >= end - 1e-6;
  const Cell = ({ n, unit, name }: { n: number; unit: string; name: string }) => (
    <View style={{ backgroundColor: "rgba(6,20,26,0.62)", borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6, minWidth: 78 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 3 }}><Num size={24} color="#ffffff">{n}</Num><T size={12} color="#cfe3df">{unit}</T></View>
      <T size={11} weight="600" color="#cfe3df">{name}</T>
    </View>
  );
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 10, flexDirection: "row", gap: 6 }}>
      <Cell n={show(Math.hypot(mix("x"), mix("z")), units)} unit={units} name={done ? "total" : t > flight.time ? "rolling" : "distance"} />
      <Cell n={show(done ? flight.height : Math.max(0, mix("y")), units)} unit={units} name={done ? "highest" : "height"} />
      <Cell n={Math.round((done ? flight.points[0]!.v : mix("v")) * 3.6)} unit="km/h" name={done ? "ball speed" : "speed"} />
    </View>
  );
});

// NHR: tracer view; pure is the perfect shot, cloud is where the golfer's own swings finish, target is where the flag stands
export const TracerView = memo(function TracerView({ place, flight, pure, cloud, target, units, play, held, slow, label }: { place?: Place | null; flight: Flight; pure?: Flight | null; cloud?: Rest[] | null; target: number; units: "m" | "yd"; play: number; held?: boolean; slow?: boolean; label: string }) {
  const { p } = useLook();
  const may = useMayPlay(play);
  const [w, setW] = useState(W);
  const k = w / W;
  const v = useRef(new Animated.Value(1)).current;
  const pace = PACE_MS * (slow ? 2 : 1);
  const g = useMemo(() => {
    const lens = place ? DRONE : NEAR;
    const cam = camera(pure ? [flight, pure] : [flight], target, lens);
    const shape = (pts: [number, number][]) => { const q = inFront(pts, 4 - lens.back); return q.length > 2 ? `M${q.map(([x, z]) => { const c = cam.at(x, 0, z); return `${c.x.toFixed(1)} ${c.y.toFixed(1)}`; }).join("L")}Z` : ""; };
    const pts = moments(flight.points), end = pts[pts.length - 1]!.t;
    const at = pts.map((q, i) => (i === pts.length - 1 ? 1 : Math.min(0.999, q.t / end) + i * 1e-7));
    const on = pts.map((q) => cam.at(q.x, q.y, q.z)), below = pts.map((q) => cam.at(q.x, 0, q.z));
    // NHR: the trail is one smooth ribbon that gets thinner with distance. It rises and falls on the picture once, so it is drawn as two still pictures, each uncovered by a moving edge
    const fly = flight.points.filter((q) => q.t <= flight.time + 1e-6);
    const flown = fly.map((q) => cam.at(q.x, q.y, q.z));
    const crest = flown.reduce((b, q, i) => (q.y < flown[b]!.y ? i : b), 0);
    const peakY = flown[crest]!.y;
    const wide2 = (from: number, to: number, size: number) => ribbon(flown.slice(from, to + 1), size);
    const trail = [[0, crest], [crest, flown.length - 1]].map(([a, b]) => ({ halo: wide2(a!, b!, 17), glow: wide2(a!, b!, 10), core: wide2(a!, b!, 5) }));
    const top = pts.reduce((b, q, i) => (on[i]!.y < on[b]!.y && q.t <= flight.time ? i : b), 0);
    const up = on.map((q, i) => (i < top ? q.y : peakY)), down = on.map((q, i) => (i <= top ? peakY : pts[i]!.t <= flight.time ? q.y : Math.max(q.y, flown[flown.length - 1]!.y)));
    for (let i = top + 1; i < down.length; i++) down[i] = Math.max(down[i]!, down[i - 1]!);
    const topPoint = fly.reduce((a, q) => (q.y > a.y ? q : a), fly[0]!);
    const line = pure ? pure.points.filter((q) => q.t <= pure.time + 1e-6).map((q, i) => { const s = cam.at(q.x, q.y, q.z); return `${i ? "L" : "M"}${s.x.toFixed(1)} ${s.y.toFixed(1)}`; }).join("") : null;
    const far = Math.max(target, flight.total) + 60;
    // NHR: a piece of ground between two distances and two sides
    const ground = (x1: number, x2: number, z: (x: number) => number) => { const a = cam.at(x1, 0, -z(x1)), b = cam.at(x1, 0, z(x1)), c = cam.at(x2, 0, z(x2)), d = cam.at(x2, 0, -z(x2)); return `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}Z`; };
    const wide = (x: number) => 15 + 5 * Math.sin(x / 45) + (x < 20 ? (20 - x) * 0.1 : 0);
    const mown = place ? band(place.line, FAIRWAY_M).map(shape) : Array.from({ length: Math.ceil((far + 11) / 12) }, (_, i) => ground(-11 + i * 12, Math.min(far, 1.4 + i * 12), wide));
    const step = units === "m" ? 50 : 45.72;
    const half = (x: number) => (place ? 9 : wide(x) + 4);
    const marks = Array.from({ length: Math.floor(Math.min(target + 25, far) / step) }, (_, i) => ({ a: cam.at((i + 1) * step, 0, -half((i + 1) * step)), b: cam.at((i + 1) * step, 0, half((i + 1) * step)), text: String((i + 1) * 50) })).filter((m, i, all) => i === 0 || all[i - 1]!.b.y - m.b.y > (place ? 11 : 7));
    const px = place ? Math.max(6, place.pin[0]) : target, pz = place ? place.pin[1] : 0;
    const flag = cam.at(px, 0, pz), tip = cam.at(px, 9, pz), green = { rx: (11 / (target + lens.back)) * cam.zoom, ry: Math.max(2.2, cam.at(target - 9, 0, 0).y - cam.at(target + 9, 0, 0).y) / 2 };
    // NHR: trees on both sides; the same every time, further ones first
    const trees = Array.from({ length: 26 }, (_, i) => { const x = 250 - i * 8.5, side = i % 2 ? 1 : -1, z = (place ? middleAt(place.line, x) : 0) + side * ((place ? 40 : 30) + ((i * 37) % 17)); return { s: cam.at(x, 0, z), h: ((8 + ((i * 53) % 7)) / (x + lens.back)) * cam.zoom, dark: i % 3 }; });
    const real = place ? { green: shape(place.green), hazards: place.hazards.map((h) => ({ type: h.type, d: shape(h.at) })) } : null;
    return { cam, real, at, on, below, end, trail, up, down, line, mown, marks, flag, tip, green, trees, land: cam.at(flight.carry, 0, flight.carrySide), landAt: Math.min(0.97, flight.time / end), top: cam.at(topPoint.x, topPoint.y, topPoint.z), topAt: Math.min(0.95, topPoint.t / end), dots: (cloud ?? []).map((c) => cam.at(c.total, 0, c.side)) };
  }, [flight, pure, cloud, target, units, place]);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (held || !may.current()) return (setRun(0), v.setValue(1));
    setRun((n) => n + 1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: g.end * pace, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [g, play, held, pace]);
  const over = (out: number[]) => v.interpolate({ inputRange: g.at, outputRange: out });
  const after = (t: number, to = 1) => v.interpolate({ inputRange: [0, t, Math.min(0.999, t + 0.012), 1], outputRange: [0, 0, to, to] });
  // NHR: the camera moves a little towards the flag while the ball is in the air
  const push = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  // NHR: the parts that never move are drawn once
  const scene = useMemo(() => {
    const hz = g.cam.horizon;
    return (
      <Svg width={w} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="tvsky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1d4f78" /><Stop offset="0.5" stopColor="#6aa3b8" /><Stop offset="1" stopColor="#f6dcb4" /></LinearGradient>
          <LinearGradient id="tvgrass" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7b9a62" /><Stop offset="0.16" stopColor="#3f7a43" /><Stop offset="1" stopColor="#17492b" /></LinearGradient>
          <RadialGradient id="tvsun" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#fff6df" stopOpacity="1" /><Stop offset="0.16" stopColor="#ffe9bd" stopOpacity="0.65" /><Stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="tvtree" cx="0.36" cy="0.26" r="0.8"><Stop offset="0" stopColor="#6f9a58" /><Stop offset="0.45" stopColor="#2f6a41" /><Stop offset="1" stopColor="#0f3524" /></RadialGradient>
          <RadialGradient id="tvtree2" cx="0.36" cy="0.26" r="0.8"><Stop offset="0" stopColor="#87a862" /><Stop offset="0.45" stopColor="#3f7a47" /><Stop offset="1" stopColor="#16432b" /></RadialGradient>
          <LinearGradient id="tvnear" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0a2417" stopOpacity="0" /><Stop offset="1" stopColor="#0a2417" stopOpacity="0.42" /></LinearGradient>
          <LinearGradient id="tvhaze" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#f6dcb4" stopOpacity="0.55" /><Stop offset="1" stopColor="#f6dcb4" stopOpacity="0" /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={hz + 1} fill="url(#tvsky)" />
        {CLOUDS.map((c, i) => <Ellipse key={`c${i}`} cx={c[0]} cy={hz * c[1]!} rx={c[2]} ry={c[3]} fill="#fff3dd" fillOpacity={c[4]} />)}
        <Circle cx={300} cy={hz - 22} r={96} fill="url(#tvsun)" />
        <Path d={`M0 ${hz}L0 ${hz - 22}Q40 ${hz - 44} 92 ${hz - 25}T190 ${hz - 30}T290 ${hz - 20}T${W} ${hz - 34}L${W} ${hz}Z`} fill="#7d9fa6" fillOpacity={0.7} />
        <Path d={`M0 ${hz}L0 ${hz - 10}Q60 ${hz - 25} 130 ${hz - 12}T260 ${hz - 10}T${W} ${hz - 17}L${W} ${hz}Z`} fill="#527a6c" />
        <Rect x={0} y={hz} width={W} height={H - hz} fill="url(#tvgrass)" />
        {g.mown.map((d, i) => <Path key={i} d={d} fill={i % 2 ? "#63a85c" : "#4f9650"} />)}
        <Rect x={0} y={hz} width={W} height={26} fill="url(#tvhaze)" />
        {g.real?.hazards.filter((h) => h.type === "water").map((h, i) => <Path key={`w${i}`} d={h.d} fill="#3f8fc4" stroke="#cfe8f5" strokeOpacity={0.6} strokeWidth={0.8} />)}
        {g.real ? <Path d={g.real.green} fill="#93dc82" stroke="#d6f5cb" strokeWidth={0.8} /> : null}
        {g.real?.hazards.filter((h) => h.type !== "water").map((h, i) => <Path key={`s${i}`} d={h.d} fill={h.type === "bunker" ? "#ecd9a3" : "#c25a4a"} fillOpacity={h.type === "bunker" ? 1 : 0.4} stroke="#8f7c4a" strokeOpacity={0.5} strokeWidth={0.6} />)}
        {g.trees.map((t, i) => (
          <G key={i}>
            <Ellipse cx={t.s.x - t.h * 0.28} cy={t.s.y + t.h * 0.01} rx={t.h * 0.62} ry={Math.max(0.8, t.h * 0.055)} fill="#06251a" fillOpacity={0.4} />
            <Path d={`M${t.s.x - t.h * 0.03} ${t.s.y}L${t.s.x - t.h * 0.018} ${t.s.y - t.h * 0.4}L${t.s.x + t.h * 0.018} ${t.s.y - t.h * 0.4}L${t.s.x + t.h * 0.03} ${t.s.y}Z`} fill="#3c2c1e" />
            {LEAVES[i % LEAVES.length]!.map((q, n) => <Ellipse key={n} cx={t.s.x + t.h * q[0]!} cy={t.s.y - t.h * q[1]!} rx={t.h * q[2]!} ry={t.h * q[3]!} fill={t.dark ? "url(#tvtree)" : "url(#tvtree2)"} />)}
          </G>
        ))}
        {g.marks.map((m) => (
          <G key={m.text}>
            <Line x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke="#ffffff" strokeOpacity={0.38} strokeWidth={0.9} />
            <SvgText x={m.b.x + 5} y={m.b.y + 3} fill="#ffffff" fontSize={10} fontFamily="sans-serif" fontWeight="700">{m.text}</SvgText>
          </G>
        ))}
        {g.real ? null : <><Ellipse cx={g.flag.x} cy={g.flag.y + 0.6} rx={g.green.rx * 1.18} ry={g.green.ry * 1.3} fill="#3f8a48" /><Ellipse cx={g.flag.x} cy={g.flag.y} rx={g.green.rx} ry={g.green.ry} fill="#9be08a" /></>}
        {g.dots.map((d, i) => <Ellipse key={i} cx={d.x} cy={d.y} rx={2.1} ry={1.2} fill="#ffe08a" fillOpacity={0.7} />)}
        {TUFTS.map((q, i) => { const s = g.cam.at(q[0]!, 0, q[1]!), t = Math.min(9, 0.16 * s.k * g.cam.zoom / 15); return t > 2.6 && s.y < H + 6 && s.x > -8 && s.x < W + 8 ? <Path key={`t${i}`} d={`M${s.x - t * 0.3} ${s.y}l${-t * 0.25} ${-t}M${s.x} ${s.y}l${t * 0.08} ${-t * 1.25}M${s.x + t * 0.3} ${s.y}l${t * 0.35} ${-t * 0.9}`} stroke={i % 3 ? "#2c6b36" : "#86bd6d"} strokeOpacity={0.55} strokeWidth={0.8} fill="none" /> : null; })}
        <Rect x={0} y={H * 0.72} width={W} height={H * 0.28} fill="url(#tvnear)" />
        <Line x1={g.flag.x} y1={g.flag.y} x2={g.tip.x} y2={g.tip.y} stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" />
        <Path d={`M${g.tip.x} ${g.tip.y}q6 -1.5 12 2.6q-6 1 -12 5z`} fill="#e63b46" />
        {g.line ? <Path d={g.line} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.6} strokeDasharray="3 5" fill="none" /> : null}
      </Svg>
    );
  }, [g, w, k]);
  const trails = useMemo(() => g.trail.map((t, i) => (
    <Svg key={i} width={w} height={H * k} viewBox={`0 0 ${W} ${H}`}>
      <Path d={t.halo} fill="#ff7a3d" fillOpacity={0.1} />
      <Path d={t.glow} fill="#ff9a4d" fillOpacity={0.3} />
      <Path d={t.core} fill="#fff0c9" />
    </Svg>
  )), [g, w, k]);
  const chip = (s: Spot, t: number, text: string, up: boolean) => {
    const x = Math.max(6, Math.min(W - 96, up ? s.x + 12 : s.x - 45));
    return (
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: x * k, top: Math.max(72, Math.min(H - 40, s.y + (up ? -34 : 12))) * k, width: 90 * k, alignItems: "center", opacity: after(t) }}>
        <View style={{ backgroundColor: "rgba(6,20,26,0.72)", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}><T size={12} weight="700" color="#ffffff">{text}</T></View>
      </Animated.View>
    );
  };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width || W)} style={{ borderRadius: radius.lg, overflow: "hidden", height: H * k, backgroundColor: "#14462b" }}>
      <Animated.View style={{ transform: [{ scale: push }], transformOrigin: [g.flag.x * k, g.flag.y * k, 0] }}>
      {scene}
      {trails.map((t, i) => {
        const edge = over((i ? g.down : g.up).map((y) => (i ? y - H : y) * k));
        const back = over((i ? g.down : g.up).map((y) => (i ? H - y : -y) * k));
        return (
          <Animated.View key={i} pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w, height: H * k, overflow: "hidden", transform: [{ translateY: edge }] }}>
            <Animated.View style={{ width: w, height: H * k, transform: [{ translateY: back }] }}>{t}</Animated.View>
          </Animated.View>
        );
      })}
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: -10 * k, top: -3 * k, width: 20 * k, height: 6 * k, borderRadius: 10 * k, backgroundColor: "rgba(2,20,12,0.45)", transform: [{ translateX: over(g.below.map((s) => s.x * k)) }, { translateY: over(g.below.map((s) => s.y * k)) }, { scale: over(g.below.map((s) => Math.max(0.2, s.k))) }] }} />
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: (g.land.x - 14) * k, top: (g.land.y - 5) * k, width: 28 * k, height: 10 * k, borderRadius: 14 * k, borderWidth: 1.6, borderColor: "#ffffff", opacity: v.interpolate({ inputRange: [0, g.landAt, g.landAt + 0.01, 1], outputRange: [0, 0, 1, 0.25] }), transform: [{ scale: v.interpolate({ inputRange: [0, g.landAt, 1], outputRange: [0.2, 0.2, 1] }) }] }} />
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: (-BALL / 2) * k, top: (-BALL / 2) * k, width: BALL * k, height: BALL * k, borderRadius: BALL, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#c9d4d0", transform: [{ translateX: over(g.on.map((s) => s.x * k)) }, { translateY: over(g.on.map((s) => (s.y - (BALL / 2) * Math.max(0.3, s.k)) * k)) }, { scale: over(g.on.map((s) => Math.max(0.3, s.k))) }] }} />
      {chip(g.top, g.topAt, `${show(flight.height, units)} ${units} high`, true)}
      {chip(g.land, g.landAt, `carry ${show(flight.carry, units)} ${units}`, false)}
      </Animated.View>
      <Live flight={flight} units={units} go={run} pace={pace} />
      <View pointerEvents="none" style={{ position: "absolute", right: 10, bottom: 8 }}><T size={11} color={p.dark ? "#dfe9e5" : "#e8f3ee"}>{slow ? "Half speed" : place ? "Real hole map. Trees, flag and ball are drawn larger" : "True perspective, larger flag"}</T></View>
    </View>
  );
});
