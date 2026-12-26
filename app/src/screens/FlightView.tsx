// NHR - Nahid Hasan Rayan
// FlightView.tsx: draws a shot from the side and from above on one distance scale, and plays it on the phone's drawing thread
import React, { memo, useContext, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { Flight, FlightPoint, Rest } from "../engine";
import { Still } from "../ui/motion";
import { useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { show } from "../core/settings";

const W = 380;
const SIDE_H = 150;
const TOP_H = 132;
const LEFT = 22;
const RIGHT = 20;
const FLOOR = SIDE_H - 12;
const MID = SIDE_H + TOP_H / 2;
// NHR: height and curve are drawn twice as large as distance, and the picture says so
const TALL = 2;
// NHR: a second in the air takes this long on screen
const PACE_MS = 430;
const BALL = 13;

const path = (pts: { x: number; y: number }[]) => pts.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("");
// NHR: at most about forty moments go to the drawing thread; the last one is always there
const thin = (pts: FlightPoint[]) => { const k = Math.max(1, Math.ceil(pts.length / 40)); return pts.filter((_, i) => i % k === 0 || i >= pts.length - 6); };

// NHR: flight view; pure is the perfect shot to compare with, cloud is where the golfer's own swings finish, play is a number that starts it again
export const FlightView = memo(function FlightView({ flight, pure, cloud, units, play, held, slow, label }: { flight: Flight; pure?: Flight | null; cloud?: Rest[] | null; units: "m" | "yd"; play: number; held?: boolean; slow?: boolean; label: string }) {
  const { p } = useLook();
  const still = useContext(Still);
  const [w, setW] = React.useState(W);
  const k = w / W;
  const v = useRef(new Animated.Value(1)).current;
  const g = useMemo(() => {
    const far = Math.max(60, flight.total, pure?.total ?? 0, ...(cloud ?? []).map((c) => c.total)) * 1.05;
    const s = (W - LEFT - RIGHT) / far;
    // NHR: a very high or very wide shot shrinks its own drawing rather than leave the picture
    const tall = Math.min(TALL, (FLOOR - 16) / (s * Math.max(flight.height, pure?.height ?? 0, 1)));
    const wide = Math.min(TALL, (TOP_H / 2 - 12) / (s * Math.max(1, ...flight.points.map((q) => Math.abs(q.z)), ...(cloud ?? []).map((c) => Math.abs(c.side)))));
    const X = (x: number) => LEFT + x * s;
    const both = (f: Flight) => ({ side: path(f.points.map((q) => ({ x: X(q.x), y: FLOOR - q.y * s * tall }))), top: path(f.points.map((q) => ({ x: X(q.x), y: MID + q.z * s * wide }))) });
    const pts = thin(flight.points), end = pts[pts.length - 1]!.t || 1;
    // NHR: every moment must be later than the one before it
    const at = pts.map((q, i) => (i === pts.length - 1 ? 1 : Math.min(0.9999, q.t / end) + i * 1e-7));
    const step = units === "m" ? 50 : 50 * 0.9144;
    return {
      X, s, wide, me: both(flight), best: pure ? both(pure) : null, at, end,
      x: pts.map((q) => X(q.x)), up: pts.map((q) => FLOOR - q.y * s * tall), over: pts.map((q) => MID + q.z * s * wide),
      marks: Array.from({ length: Math.floor(far / step) }, (_, i) => ({ x: X((i + 1) * step), text: String((i + 1) * 50) })), scale: tall < TALL - 0.05 || wide < TALL - 0.05,
    };
  }, [flight, pure, cloud, units]);
  useEffect(() => {
    // NHR: while a slider is held the whole line shows at once and follows the finger
    if (still || held) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: g.end * PACE_MS * (slow ? 2 : 1), easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [g, play, still, held, slow]);
  const move = (out: number[]) => v.interpolate({ inputRange: g.at, outputRange: out.map((o) => o * k) });
  const ball = (y: number[], key: string) => (
    <Animated.View key={key} pointerEvents="none" style={{ position: "absolute", left: -BALL / 2, top: -BALL / 2, width: BALL, height: BALL, borderRadius: BALL / 2, backgroundColor: "#ffffff", borderWidth: 2, borderColor: p.pin, transform: [{ translateX: move(g.x) }, { translateY: move(y) }] }} />
  );
  // NHR: the line appears behind the ball: a window slides open while the drawing inside it stands still
  const open = move(g.x);
  const shut = Animated.subtract(w, open);
  const H = SIDE_H + TOP_H;
  const pine = p.dark ? "#0c2f24" : "#0a4a39";
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width || W)} style={{ borderRadius: radius.lg, overflow: "hidden", height: H * k, backgroundColor: pine }}>
      <Svg width={w} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0b2a3a" /><Stop offset="0.7" stopColor="#14555a" /><Stop offset="1" stopColor="#2f8066" /></LinearGradient>
          <LinearGradient id="turf" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#0f5a40" /><Stop offset="1" stopColor="#1c7a54" /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={FLOOR} fill="url(#sky)" />
        <Rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="url(#turf)" />
        {g.marks.map((m) => (
          <G key={m.text}>
            <Line x1={m.x} y1={18} x2={m.x} y2={H} stroke="#ffffff" strokeOpacity={0.13} />
            <SvgText x={m.x} y={12} fill="#ffffff" fillOpacity={0.8} fontSize={10} fontFamily="sans-serif" fontWeight="600" textAnchor="middle">{m.text}</SvgText>
          </G>
        ))}
        <Line x1={LEFT} y1={MID} x2={W} y2={MID} stroke="#ffffff" strokeOpacity={0.35} strokeDasharray="2 6" />
        <SvgText x={6} y={28} fill="#ffffff" fillOpacity={0.75} fontSize={10} fontFamily="sans-serif" fontWeight="600">Side</SvgText>
        <SvgText x={6} y={SIDE_H + 12} fill="#ffffff" fillOpacity={0.75} fontSize={10} fontFamily="sans-serif" fontWeight="600">Above</SvgText>
        {cloud?.map((c, i) => <Circle key={i} cx={g.X(c.total)} cy={MID + c.side * g.s * g.wide} r={2.6} fill="#ffe08a" fillOpacity={0.62} />)}
        {g.best ? <><Path d={g.best.side} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray="4 5" fill="none" /><Path d={g.best.top} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray="4 5" fill="none" /></> : null}
        <Ellipse cx={LEFT} cy={FLOOR + 2} rx={7} ry={2} fill="#000000" fillOpacity={0.25} />
      </Svg>
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w, height: H * k, overflow: "hidden", transform: [{ translateX: Animated.multiply(shut, -1) }] }}>
        <Animated.View style={{ transform: [{ translateX: shut }] }}>
          <Svg width={w} height={H * k} viewBox={`0 0 ${W} ${H}`}>
            <Path d={g.me.side} stroke="#ff6b5c" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d={g.me.top} stroke="#ff6b5c" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>
      {ball(g.up, "a")}
      {ball(g.over, "b")}
    </View>
  );
});
