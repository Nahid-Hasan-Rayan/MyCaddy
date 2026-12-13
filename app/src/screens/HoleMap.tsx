// NHR - Nahid Hasan Rayan
// HoleMap.tsx: the hole drawn green-up from the pack, with the player, pin, shot oval and tap-to-measure
import React, { useMemo, useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Polyline } from "react-native-svg";
import { centroidOf, toMeters, fromMeters, type LatLng } from "../engine";
import type { PackHole } from "../core/course";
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

// NHR: hole map screen
export function HoleMap({ hole, player, pin, oval, tap, onTap, height = 300, plain }: Props) {
  const { p } = useLook();
  const [w, setW] = useState(340);
  const f = useMemo(() => frame(hole), [hole]);
  const shapes = useMemo(() => {
    const pts = (a: LatLng[]) => a.map(f.fwd);
    return { line: pts(hole.line ?? []), green: pts(hole.green), hz: hole.hazards.map((h) => ({ t: h.type, pts: pts(h.polygon) })) };
  }, [hole, f]);
  const all = [...shapes.line, ...shapes.green, ...(player ? [f.fwd(player)] : [])];
  const pad = 25;
  const x0 = Math.min(...all.map((q) => q.x)) - pad;
  const x1 = Math.max(...all.map((q) => q.x)) + pad;
  const y0 = Math.min(...all.map((q) => q.y)) - pad;
  const y1 = Math.max(...all.map((q) => q.y)) + pad;
  const scale = Math.min(w / (x1 - x0), height / (y1 - y0));
  const ox = (w - (x1 - x0) * scale) / 2;
  const oy = (height - (y1 - y0) * scale) / 2;
  const X = (x: number) => ox + (x - x0) * scale;
  const Y = (y: number) => oy + (y1 - y) * scale;
  const str = (a: { x: number; y: number }[]) => a.map((q) => `${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join(" ");
  const me = player ? f.fwd(player) : null;
  const pn = f.fwd(pin);
  const tp = tap ? f.fwd(tap) : null;
  let ell: React.ReactNode = null;
  if (oval && me) {
    const dx = pn.x - me.x;
    const dy = pn.y - me.y;
    const L = Math.hypot(dx, dy) || 1;
    const d = Math.min(oval.mean, L);
    const cx = X(me.x + (dx / L) * d);
    const cy = Y(me.y + (dy / L) * d);
    const ang = (Math.atan2(-(dy / L), dx / L) * 180) / Math.PI;
    ell = <Ellipse cx={cx} cy={cy} rx={oval.sd * scale} ry={oval.across * scale} rotation={ang} originX={cx} originY={cy} fill={p.accent} fillOpacity={0.16} stroke={p.accent} strokeDasharray="5 4" />;
  }
  const press = (e: { nativeEvent: { locationX: number; locationY: number } }) => {
    const x = (e.nativeEvent.locationX - ox) / scale + x0;
    const y = y1 - (e.nativeEvent.locationY - oy) / scale;
    onTap(f.back(x, y));
  };
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: 20, overflow: "hidden", backgroundColor: plain ? p.surface2 : p.rough }}>
      <Pressable accessibilityLabel={`Map of hole ${hole.n}. Tap to measure to a point.`} onPress={press}>
        <Svg width={w} height={height}>
          {shapes.hz.filter((h) => h.t === "water").map((h, i) => <Polygon key={`w${i}`} points={str(h.pts)} fill={plain ? "none" : p.water} stroke="#3d8fd1" />)}
          {shapes.line.length > 1 && <Polyline points={str(shapes.line)} fill="none" stroke={plain ? p.muted : p.fairway} strokeWidth={Math.max(14, 30 * scale)} strokeLinecap="round" strokeLinejoin="round" opacity={plain ? 0.15 : 0.9} />}
          <Polygon points={str(shapes.green)} fill={plain ? "none" : p.green} stroke="#2d7a2f" strokeWidth={1.5} />
          {shapes.hz.filter((h) => h.t === "bunker").map((h, i) => <Polygon key={`b${i}`} points={str(h.pts)} fill={plain ? "none" : p.sand} stroke="#b9a66d" />)}
          {ell}
          {shapes.line.length > 1 && <Polyline points={str(shapes.line)} fill="none" stroke="#ffffff" strokeDasharray="4 4" opacity={0.85} />}
          {me && tp ? (
            <G>
              <Line x1={X(me.x)} y1={Y(me.y)} x2={X(tp.x)} y2={Y(tp.y)} stroke="#d23b2f" strokeWidth={2} />
              <Line x1={X(tp.x)} y1={Y(tp.y)} x2={X(pn.x)} y2={Y(pn.y)} stroke="#d23b2f" strokeWidth={2} strokeDasharray="4 4" />
              <Circle cx={X(tp.x)} cy={Y(tp.y)} r={6} fill="#ffffff" stroke="#d23b2f" strokeWidth={2} />
            </G>
          ) : me ? <Line x1={X(me.x)} y1={Y(me.y)} x2={X(pn.x)} y2={Y(pn.y)} stroke="#111611" strokeWidth={1.4} opacity={0.75} /> : null}
          <Path d={`M${X(pn.x)} ${Y(pn.y)}v-16l10 4.5-10 4.5`} fill="#d23b2f" stroke="#111611" />
          {me && <Circle cx={X(me.x)} cy={Y(me.y)} r={6} fill="#1d4f91" stroke="#ffffff" strokeWidth={2} />}
        </Svg>
      </Pressable>
    </View>
  );
}
