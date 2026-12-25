// NHR - Nahid Hasan Rayan
// HoleMap.tsx: the hole drawn green-up like a yardage book, with the player, pin, shot oval and tap-to-measure
import React, { memo, useMemo, useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Polyline, Text as Label } from "react-native-svg";
import { centroidOf, toMeters, fromMeters, type LatLng } from "../engine";
import type { PackHole } from "../core/course";
import { sameWay } from "../core/shape";
import { useLook } from "../ui/kit";

interface Props {
  hole: PackHole;
  player: LatLng | null;
  pin: LatLng;
  oval: { mean: number; sd: number; across: number } | null;
  tap: LatLng | null;
  onTap: (p: LatLng) => void;
  height?: number;
  plain?: boolean;
  inset?: number;
  band?: { distance: number; giveOrTake: number } | null;
  marks?: boolean;
  units?: "m" | "yd";
  dots?: { at: LatLng; bad: boolean }[];
  facing?: LatLng | null;
  // NHR: where the caddy says to aim
  aim?: LatLng | null;
}

// NHR: local frame: origin at the first line point, rotated so the green is straight up
function frame(hole: PackHole) {
  const o = hole.line?.[0] ?? hole.tee ?? hole.green[0]!;
  const g = toMeters(o, centroidOf(hole.green));
  const a = Math.atan2(g.x, g.y);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const fwd = (p: LatLng) => {
    const m = toMeters(o, p);
    return { x: m.x * c - m.y * s, y: m.x * s + m.y * c };
  };
  const back = (x: number, y: number): LatLng => fromMeters(o, x * c + y * s, -x * s + y * c);
  return { fwd, back };
}

// NHR: where the hole's centre line is a given distance from the green, for the yardage marks
function crossing(line: { x: number; y: number }[], c: { x: number; y: number }, r: number): { x: number; y: number } | null {
  for (let i = line.length - 1; i > 0; i--) {
    const a = line[i]!;
    const b = line[i - 1]!;
    const da = Math.hypot(a.x - c.x, a.y - c.y);
    const db = Math.hypot(b.x - c.x, b.y - c.y);
    if (da <= r && db > r) {
      const k = (r - da) / (db - da);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  return null;
}

interface Still {
  line: string;
  green: string;
  water: string;
  sand: string;
  width: number;
  plain: boolean;
  arcs: string;
  labels: { n: number; x: number; y: number }[];
  w: number;
  height: number;
}
// NHR: the ground never moves, so it is a picture of its own: drawn once and left alone while the golfer walks
const Ground = memo(function Ground({ line, green, water, sand, width, plain, arcs, labels, w, height }: Still) {
  const { p } = useLook();
  return (
    <Svg width={w} height={height}>
      {line ? <Polyline points={line} fill="none" stroke={plain ? p.muted : p.fairway} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={plain ? 0.2 : 1} /> : null}
      {water ? <Path d={water} fill={plain ? "none" : p.water} stroke={p.water} strokeWidth={plain ? 2 : 0} /> : null}
      <Polygon points={green} fill={plain ? "none" : p.green} stroke={plain ? p.ink : p.green} strokeWidth={2} strokeLinejoin="round" />
      {sand ? <Path d={sand} fill={plain ? "none" : p.sand} stroke={p.sand} strokeWidth={1} /> : null}
      {arcs ? <Path d={arcs} stroke={p.ink} strokeOpacity={0.45} strokeWidth={1.2} fill="none" /> : null}
      {labels.map((l) => <Label key={l.n} x={l.x} y={l.y} fill={p.ink} fillOpacity={0.75} fontSize={12} fontWeight="600" fontFamily="sans-serif">{String(l.n)}</Label>)}
    </Svg>
  );
});

// NHR: hole map screen; inset keeps the left side clear for the distances
export const HoleMap = memo(function HoleMap({ hole, player, pin, oval, tap, onTap, height = 300, plain, inset = 0, band, marks, units = "m", dots, facing, aim }: Props) {
  const { p } = useLook();
  const [w, setW] = useState(340);
  const f = useMemo(() => frame(hole), [hole]);
  const shapes = useMemo(() => {
    const pts = (a: LatLng[]) => a.map(f.fwd);
    return { line: pts(hole.line ?? []), green: pts(hole.green), centre: f.fwd(centroidOf(hole.green)), hz: hole.hazards.map((h) => ({ t: h.type, pts: pts(h.polygon) })) };
  }, [hole, f]);
  const dotXY = useMemo(() => (dots ?? []).map((d) => ({ ...f.fwd(d.at), bad: d.bad })), [dots, f]);
  // NHR: the view grows to hold the golfer in 20 m steps, so the map stays still instead of rescaling at every fix
  const all = useMemo(() => [...shapes.line, ...shapes.green], [shapes]);
  const box = useMemo(() => ({ x0: Math.min(...all.map((q) => q.x)), x1: Math.max(...all.map((q) => q.x)), y0: Math.min(...all.map((q) => q.y)), y1: Math.max(...all.map((q) => q.y)) }), [all]);
  const at = player ? f.fwd(player) : null;
  const step = (x: number) => Math.ceil(Math.max(0, x) / 20) * 20;
  const pad = 22;
  const x0 = box.x0 - pad - (at ? step(box.x0 - at.x) : 0);
  const x1 = box.x1 + pad + (at ? step(at.x - box.x1) : 0);
  const y0 = box.y0 - pad - (at ? step(box.y0 - at.y) : 0);
  const y1 = box.y1 + pad + (at ? step(at.y - box.y1) : 0);
  const room = w - inset;
  const scale = Math.min(room / (x1 - x0), height / (y1 - y0));
  const ox = inset + (room - (x1 - x0) * scale) / 2;
  const oy = (height - (y1 - y0) * scale) / 2;
  const X = (x: number) => ox + (x - x0) * scale;
  const Y = (y: number) => oy + (y1 - y) * scale;
  const str = (a: { x: number; y: number }[]) => a.map((q) => `${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join(" ");
  const perUnit = units === "yd" ? 0.9144 : 1;
  // NHR: a short arc around c at radius r, centred on the direction of q
  const arc = (c: { x: number; y: number }, q: { x: number; y: number }, r: number, halfWidth: number) => {
    const a = Math.atan2(q.y - c.y, q.x - c.x);
    const h = Math.min(0.9, halfWidth / r);
    const at = (t: number) => `${X(c.x + r * Math.cos(t)).toFixed(1)} ${Y(c.y + r * Math.sin(t)).toFixed(1)}`;
    return `M${at(a - h)}A${(r * scale).toFixed(1)} ${(r * scale).toFixed(1)} 0 0 0 ${at(a + h)}`;
  };
  // NHR: many shapes of one colour are one path, which the phone draws far quicker than one view for each
  const path = (l: { x: number; y: number }[][]) => l.map(sameWay).map((a) => `M${str(a).replace(/ /g, "L")}Z`).join("");
  const found = useMemo(() => (marks ? [100, 150, 200, 250].flatMap((n) => {
    const q = crossing(shapes.line, shapes.centre, n * perUnit);
    return q ? [{ n, q }] : [];
  }) : []), [marks, shapes, perUnit]);
  const ground = useMemo(() => ({
    line: shapes.line.length > 1 ? str(shapes.line) : "",
    green: str(shapes.green),
    water: path(shapes.hz.filter((h) => h.t === "water").map((h) => h.pts)),
    sand: path(shapes.hz.filter((h) => h.t === "bunker").map((h) => h.pts)),
    width: Math.max(14, 34 * scale),
    arcs: found.map(({ n, q }) => arc(shapes.centre, q, n * perUnit, 20)).join(""),
    labels: found.map(({ n, q }) => ({ n, x: Math.min(w - 26, X(q.x) + 22 * scale + 5), y: Y(q.y) + 4 })),
  }), [shapes, found, x0, x1, y0, y1, w, height, inset]);
  // NHR: hundreds of simulated balls, as two paths: the safe ones and the ones in trouble
  const balls = useMemo(() => {
    const ring = (d: { x: number; y: number }) => `M${(X(d.x) - 2.6).toFixed(1)} ${Y(d.y).toFixed(1)}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0`;
    return { ok: dotXY.filter((d) => !d.bad).map(ring).join(""), bad: dotXY.filter((d) => d.bad).map(ring).join("") };
  }, [dotXY, x0, x1, y0, y1, w, height, inset]);
  const me = at;
  const pn = f.fwd(pin);
  const tp = tap ? f.fwd(tap) : null;
  const am = aim ? f.fwd(aim) : null;
  let ell: React.ReactNode = null;
  if (oval && me) {
    const to = am ?? pn;
    const dx = to.x - me.x;
    const dy = to.y - me.y;
    const L = Math.hypot(dx, dy) || 1;
    const d = Math.min(oval.mean, L);
    const cx = X(me.x + (dx / L) * d);
    const cy = Y(me.y + (dy / L) * d);
    const ang = (Math.atan2(-(dy / L), dx / L) * 180) / Math.PI;
    ell = <Ellipse cx={cx} cy={cy} rx={oval.sd * scale} ry={oval.across * scale} rotation={ang} originX={cx} originY={cy} fill={p.ink} fillOpacity={0.12} stroke={p.ink} strokeWidth={1.5} strokeDasharray="5 4" />;
  }
  const press = (e: { nativeEvent: { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number } }) => {
    const n = e.nativeEvent;
    const px = n.locationX ?? n.offsetX;
    const py = n.locationY ?? n.offsetY;
    // NHR: a screen reader's tap carries no place on the map, so there is nothing to measure
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    onTap(f.back((px! - ox) / scale + x0, y1 - (py! - oy) / scale));
  };
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ overflow: "hidden", backgroundColor: plain ? p.surface2 : p.rough }}>
      <Pressable accessibilityLabel={`Map of hole ${hole.n}. Tap to measure to a point.`} onPress={press}>
        {/* NHR: touches go to the map itself, not to a shape inside it, so the measured point is where the finger is */}
        <View pointerEvents="none">
        <Ground {...ground} plain={!!plain} w={w} height={height} />
        <Svg width={w} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
          {ell}
          {balls.ok ? <Path d={balls.ok} fill={p.ink} fillOpacity={0.55} /> : null}
          {balls.bad ? <Path d={balls.bad} fill={p.danger} fillOpacity={0.9} /> : null}
          {band && me && band.distance > 5 ? <Path d={arc(me, pn, band.distance, 26)} stroke={p.pin} strokeOpacity={0.32} strokeWidth={Math.max(4, 2 * band.giveOrTake * scale)} fill="none" /> : null}
          {me && tp ? (
            <G>
              <Line x1={X(me.x)} y1={Y(me.y)} x2={X(tp.x)} y2={Y(tp.y)} stroke={p.ink} strokeWidth={2} />
              <Line x1={X(tp.x)} y1={Y(tp.y)} x2={X(pn.x)} y2={Y(pn.y)} stroke={p.ink} strokeWidth={2} strokeDasharray="4 4" />
              <Circle cx={X(tp.x)} cy={Y(tp.y)} r={8} fill={p.surface} stroke={p.ink} strokeWidth={2.5} />
            </G>
          ) : me && am ? (
            <G>
              <Line x1={X(me.x)} y1={Y(me.y)} x2={X(am.x)} y2={Y(am.y)} stroke={p.accent} strokeWidth={3} />
              <Circle cx={X(am.x)} cy={Y(am.y)} r={7} fill="none" stroke={p.accent} strokeWidth={2.5} />
              <Circle cx={X(am.x)} cy={Y(am.y)} r={2} fill={p.accent} />
            </G>
          ) : me ? <Line x1={X(me.x)} y1={Y(me.y)} x2={X(pn.x)} y2={Y(pn.y)} stroke={p.ink} strokeWidth={1.5} opacity={0.6} /> : null}
          <Path d={`M${X(pn.x)} ${Y(pn.y)}v-22`} stroke={p.ink} strokeWidth={2.4} strokeLinecap="round" />
          <Path d={`M${X(pn.x) + 1} ${Y(pn.y) - 22}l14 5.5-14 5.5z`} fill={p.pin} />
          {me && facing ? (() => {
            // NHR: a fixed-size arrow on screen, pointing the way the golfer faces in the demo
            const q = f.fwd(facing);
            const a = Math.atan2(-(q.y - me.y), q.x - me.x);
            const tip = { x: X(me.x) + Math.cos(a) * 30, y: Y(me.y) + Math.sin(a) * 30 };
            const side = (t: number) => `${(tip.x - Math.cos(a + t) * 12).toFixed(1)} ${(tip.y - Math.sin(a + t) * 12).toFixed(1)}`;
            return (
              <G>
                <Line x1={X(me.x)} y1={Y(me.y)} x2={tip.x} y2={tip.y} stroke={p.accent} strokeWidth={4} strokeLinecap="round" />
                <Path d={`M${tip.x.toFixed(1)} ${tip.y.toFixed(1)}L${side(0.5)}L${side(-0.5)}Z`} fill={p.accent} />
              </G>
            );
          })() : null}
          {me && <Circle cx={X(me.x)} cy={Y(me.y)} r={8} fill={p.accent} stroke={p.surface} strokeWidth={3} />}
        </Svg>
        </View>
      </Pressable>
    </View>
  );
});
