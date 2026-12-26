// NHR - Nahid Hasan Rayan
// TracerView.tsx: the shot as television shows it: from behind the golfer, with a tracer, a shadow, bounces and live numbers.
// NHR: every place on the picture is worked out by perspective before the ball leaves; the phone's drawing thread then plays it, so nothing is computed while it moves
import React, { memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { Flight, FlightPoint, Rest } from "../engine";
import { Still } from "../ui/motion";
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
const SEGMENTS = 34;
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

const Live = memo(function Live({ flight, units, go, pace, still }: { flight: Flight; units: "m" | "yd"; go: number; pace: number; still: boolean }) {
  const end = flight.points[flight.points.length - 1]!.t;
  const [t, setT] = useState(end);
  useEffect(() => {
    if (still) return setT(end);
    const from = Date.now();
    setT(0);
    // NHR: ten times a second is enough to read, and leaves the phone alone in between
    const id = setInterval(() => {
      const now = ((Date.now() - from) / pace);
      setT(Math.min(end, now));
      if (now >= end) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [flight, go, pace, still]);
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
  const quiet = useContext(Still);
  const still = quiet || !!held;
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
    // NHR: the tracer is made of short pieces that switch on one after another; they get thinner as the ball gets smaller
    const fly = flight.points.filter((q) => q.t <= flight.time + 1e-6);
    const cuts = Array.from({ length: SEGMENTS + 1 }, (_, i) => fly[Math.round(Math.pow(i / SEGMENTS, 1.6) * (fly.length - 1))]!).filter((q, i, a) => i === 0 || q !== a[i - 1]);
    const pieces = cuts.slice(1).map((q, i) => {
      const a = cam.at(cuts[i]!.x, cuts[i]!.y, cuts[i]!.z), b = cam.at(q.x, q.y, q.z);
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, long: Math.hypot(b.x - a.x, b.y - a.y) + 1.5, turn: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, thick: Math.max(2.4, 7 * Math.sqrt((a.k + b.k) / 2)), from: Math.min(0.98, cuts[i]!.t / end), to: Math.min(0.99, q.t / end) };
    });
    const topPoint = fly.reduce((a, q) => (q.y > a.y ? q : a), fly[0]!);
    const line = pure ? pure.points.filter((q) => q.t <= pure.time + 1e-6).map((q, i) => { const s = cam.at(q.x, q.y, q.z); return `${i ? "L" : "M"}${s.x.toFixed(1)} ${s.y.toFixed(1)}`; }).join("") : null;
    const far = Math.max(target, flight.total) + 60;
    // NHR: a piece of ground between two distances and two sides
    const ground = (x1: number, x2: number, z: (x: number) => number) => { const a = cam.at(x1, 0, -z(x1)), b = cam.at(x1, 0, z(x1)), c = cam.at(x2, 0, z(x2)), d = cam.at(x2, 0, -z(x2)); return `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}Z`; };
    const wide = (x: number) => 15 + 5 * Math.sin(x / 45) + (x < 20 ? (20 - x) * 0.1 : 0);
    const mown = place ? band(place.line, FAIRWAY_M).map(shape) : Array.from({ length: Math.ceil((far + 11) / 12) }, (_, i) => ground(-11 + i * 12, Math.min(far, 1.4 + i * 12), wide));
    const step = units === "m" ? 50 : 45.72;
    const half = (x: number) => (place ? 9 : wide(x) + 4);
    const marks = Array.from({ length: Math.floor(Math.min(target + 25, far) / step) }, (_, i) => ({ a: cam.at((i + 1) * step, 0, -half((i + 1) * step)), b: cam.at((i + 1) * step, 0, half((i + 1) * step)), text: String((i + 1) * 50) })).filter((m, i, all) => i === 0 || all[i - 1]!.b.y - m.b.y > 7);
    const px = place ? Math.max(6, place.pin[0]) : target, pz = place ? place.pin[1] : 0;
    const flag = cam.at(px, 0, pz), tip = cam.at(px, 9, pz), green = { rx: (11 / (target + lens.back)) * cam.zoom, ry: Math.max(2.2, cam.at(target - 9, 0, 0).y - cam.at(target + 9, 0, 0).y) / 2 };
    // NHR: trees on both sides; the same every time, further ones first
    const trees = Array.from({ length: 26 }, (_, i) => { const x = 250 - i * 8.5, side = i % 2 ? 1 : -1, z = (place ? middleAt(place.line, x) : 0) + side * ((place ? 40 : 30) + ((i * 37) % 17)); return { s: cam.at(x, 0, z), h: ((8 + ((i * 53) % 7)) / (x + lens.back)) * cam.zoom, dark: i % 3 }; });
    const real = place ? { green: shape(place.green), hazards: place.hazards.map((h) => ({ type: h.type, d: shape(h.at) })) } : null;
    return { cam, real, at, on, below, end, pieces, line, mown, marks, flag, tip, green, trees, land: cam.at(flight.carry, 0, flight.carrySide), landAt: Math.min(0.97, flight.time / end), top: cam.at(topPoint.x, topPoint.y, topPoint.z), topAt: Math.min(0.95, topPoint.t / end), dots: (cloud ?? []).map((c) => cam.at(c.total, 0, c.side)) };
  }, [flight, pure, cloud, target, units, place]);
  useEffect(() => {
    if (still) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: g.end * pace, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [g, play, still, pace]);
  const over = (out: number[]) => v.interpolate({ inputRange: g.at, outputRange: out });
  const after = (t: number, to = 1) => v.interpolate({ inputRange: [0, t, Math.min(0.999, t + 0.012), 1], outputRange: [0, 0, to, to] });
  // NHR: the parts that never move are drawn once
  const scene = useMemo(() => {
    const hz = g.cam.horizon;
    return (
      <Svg width={w} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="tvsky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#12395c" /><Stop offset="0.55" stopColor="#3f7f9d" /><Stop offset="1" stopColor="#f3c997" /></LinearGradient>
          <LinearGradient id="tvgrass" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#5d8a4f" /><Stop offset="0.25" stopColor="#2f6b3c" /><Stop offset="1" stopColor="#14462b" /></LinearGradient>
          <RadialGradient id="tvsun" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#fff3d6" stopOpacity="0.95" /><Stop offset="0.25" stopColor="#ffe1a8" stopOpacity="0.5" /><Stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={hz + 1} fill="url(#tvsky)" />
        <Circle cx={300} cy={hz - 26} r={80} fill="url(#tvsun)" />
        <Path d={`M0 ${hz}L0 ${hz - 20}Q40 ${hz - 40} 92 ${hz - 22}T190 ${hz - 26}T290 ${hz - 18}T${W} ${hz - 30}L${W} ${hz}Z`} fill="#4c7686" fillOpacity={0.75} />
        <Path d={`M0 ${hz}L0 ${hz - 9}Q60 ${hz - 22} 130 ${hz - 10}T260 ${hz - 9}T${W} ${hz - 15}L${W} ${hz}Z`} fill="#2f5f58" />
        <Rect x={0} y={hz} width={W} height={H - hz} fill="url(#tvgrass)" />
        {g.mown.map((d, i) => <Path key={i} d={d} fill={i % 2 ? "#57a35a" : "#4b944f"} />)}
        {g.real?.hazards.filter((h) => h.type === "water").map((h, i) => <Path key={`w${i}`} d={h.d} fill="#3f8fc4" stroke="#cfe8f5" strokeOpacity={0.6} strokeWidth={0.8} />)}
        {g.real ? <Path d={g.real.green} fill="#93dc82" stroke="#d6f5cb" strokeWidth={0.8} /> : null}
        {g.real?.hazards.filter((h) => h.type !== "water").map((h, i) => <Path key={`s${i}`} d={h.d} fill={h.type === "bunker" ? "#ecd9a3" : "#c25a4a"} fillOpacity={h.type === "bunker" ? 1 : 0.4} stroke="#8f7c4a" strokeOpacity={0.5} strokeWidth={0.6} />)}
        {g.trees.map((t, i) => (
          <G key={i}>
            <Ellipse cx={t.s.x} cy={t.s.y} rx={t.h * 0.42} ry={Math.max(0.8, t.h * 0.05)} fill="#06251a" fillOpacity={0.45} />
            <Ellipse cx={t.s.x} cy={t.s.y - t.h * 0.56} rx={t.h * 0.34} ry={t.h * 0.46} fill={["#1d5136", "#17462f", "#245c3c"][t.dark]} />
            <Ellipse cx={t.s.x + t.h * 0.09} cy={t.s.y - t.h * 0.7} rx={t.h * 0.2} ry={t.h * 0.26} fill="#3b7a4a" fillOpacity={0.55} />
          </G>
        ))}
        {g.marks.map((m) => (
          <G key={m.text}>
            <Line x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1} />
            <SvgText x={m.b.x + 5} y={m.b.y + 3} fill="#ffffff" fontSize={10} fontFamily="sans-serif" fontWeight="700">{m.text}</SvgText>
          </G>
        ))}
        {g.real ? null : <Ellipse cx={g.flag.x} cy={g.flag.y} rx={g.green.rx} ry={g.green.ry} fill="#8fd67f" />}
        {g.dots.map((d, i) => <Ellipse key={i} cx={d.x} cy={d.y} rx={2.3} ry={1.4} fill="#ffe08a" fillOpacity={0.85} />)}
        <Line x1={g.flag.x} y1={g.flag.y} x2={g.tip.x} y2={g.tip.y} stroke="#ffffff" strokeWidth={1.4} />
        <Path d={`M${g.tip.x} ${g.tip.y}l11 3.5l-11 3.5z`} fill="#ff4d4d" />
        {g.line ? <Path d={g.line} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.6} strokeDasharray="3 5" fill="none" /> : null}
      </Svg>
    );
  }, [g, w, k]);
  const chip = (s: Spot, t: number, text: string, up: boolean) => {
    const x = Math.max(6, Math.min(W - 96, s.x - 45));
    return (
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: x * k, top: Math.max(66, Math.min(H - 40, s.y + (up ? -34 : 12))) * k, width: 90 * k, alignItems: "center", opacity: after(t) }}>
        <View style={{ backgroundColor: "rgba(6,20,26,0.72)", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}><T size={12} weight="700" color="#ffffff">{text}</T></View>
      </Animated.View>
    );
  };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width || W)} style={{ borderRadius: radius.lg, overflow: "hidden", height: H * k, backgroundColor: "#14462b" }}>
      {scene}
      {[1, 0].map((glow) => g.pieces.map((s, i) => (
        <Animated.View key={`${glow}${i}`} pointerEvents="none" style={{ position: "absolute", left: (s.x - s.long / 2) * k, top: (s.y - (s.thick * (glow ? 2.6 : 1)) / 2) * k, width: s.long * k, height: s.thick * (glow ? 2.6 : 1) * k, borderRadius: s.thick * k, backgroundColor: glow ? "#ff7a3d" : "#ffdf9e", opacity: v.interpolate({ inputRange: [0, Math.max(1e-6, s.from), Math.max(2e-6, s.to), 1], outputRange: [0, 0, glow ? 0.26 : 1, glow ? 0.26 : 1] }), transform: [{ rotate: `${s.turn}deg` }] }} />
      )))}
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: -10 * k, top: -3 * k, width: 20 * k, height: 6 * k, borderRadius: 10 * k, backgroundColor: "rgba(2,20,12,0.45)", transform: [{ translateX: over(g.below.map((s) => s.x * k)) }, { translateY: over(g.below.map((s) => s.y * k)) }, { scale: over(g.below.map((s) => Math.max(0.2, s.k))) }] }} />
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: (g.land.x - 14) * k, top: (g.land.y - 5) * k, width: 28 * k, height: 10 * k, borderRadius: 14 * k, borderWidth: 1.6, borderColor: "#ffffff", opacity: v.interpolate({ inputRange: [0, g.landAt, g.landAt + 0.01, 1], outputRange: [0, 0, 1, 0.25] }), transform: [{ scale: v.interpolate({ inputRange: [0, g.landAt, 1], outputRange: [0.2, 0.2, 1] }) }] }} />
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: (-BALL / 2) * k, top: (-BALL / 2) * k, width: BALL * k, height: BALL * k, borderRadius: BALL, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#c9d4d0", transform: [{ translateX: over(g.on.map((s) => s.x * k)) }, { translateY: over(g.on.map((s) => (s.y - (BALL / 2) * Math.max(0.3, s.k)) * k)) }, { scale: over(g.on.map((s) => Math.max(0.3, s.k))) }] }} />
      {chip(g.top, g.topAt, `${show(flight.height, units)} ${units} high`, true)}
      {chip(g.land, g.landAt, `carry ${show(flight.carry, units)} ${units}`, false)}
      <Live flight={flight} units={units} go={play} pace={pace} still={still} />
      <View pointerEvents="none" style={{ position: "absolute", right: 10, bottom: 8 }}><T size={11} color={p.dark ? "#dfe9e5" : "#e8f3ee"}>{slow ? "Half speed" : place ? "Real hole map. Trees, flag and ball are drawn larger" : "True perspective, larger flag"}</T></View>
    </View>
  );
});
