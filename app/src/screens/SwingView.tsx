// NHR - Nahid Hasan Rayan
// SwingView.tsx: the swing from the front at tour tempo: arms and club turn like two linked levers, on the phone's drawing thread
import React, { memo, useContext, useEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Ellipse, Line, Path, Rect } from "react-native-svg";
import { Still } from "../ui/motion";
import { T, useLook } from "../ui/kit";
import { radius } from "../ui/theme";
import { BEATS, SWING, type Hand } from "../core/lab";

const W = 380;
const H = 300;
// NHR: room for the words above the swing
const LOW = 32;
const SHOULDER = { x: 178, y: 104 + LOW };
const ARMS = 60;
const FLOOR = 236 + LOW;
const CLUB = FLOOR - SHOULDER.y - ARMS - 2;
const SPAN = SWING[SWING.length - 1]!.t;
const at = SWING.map((s) => s.t / SPAN);
const RAD = Math.PI / 180;

// NHR: where the club head is in one pose; down is 0 degrees and clockwise is backwards
const head = (arms: number, wrists: number) => ({
  x: SHOULDER.x - Math.sin(arms * RAD) * ARMS - Math.sin((arms + wrists) * RAD) * CLUB,
  y: SHOULDER.y + Math.cos(arms * RAD) * ARMS + Math.cos((arms + wrists) * RAD) * CLUB,
});
// NHR: the path of the club head, drawn as dots at equal times, so wide gaps mean high speed
const DOTS = (() => {
  const out: { x: number; y: number; down: boolean }[] = [];
  for (let t = 0.2; t < SPAN - 0.2; t += 0.022) {
    const i = Math.max(1, SWING.findIndex((s) => s.t >= t)), a = SWING[i - 1]!, b = SWING[i]!, s = (t - a.t) / (b.t - a.t);
    out.push({ ...head(a.arms + (b.arms - a.arms) * s, a.wrists + (b.wrists - a.wrists) * s), down: t > BEATS.top });
  }
  return out;
})();
const NAMES: [number, string][] = [[0, "Set up"], [BEATS.back, "Turn back, slowly"], [BEATS.top, "Start down from the hips"], [BEATS.impact - 0.05, "Strike: arms and club in line"], [BEATS.impact + 0.16, "Hold the finish"]];

// NHR: swing view; onHit is called at the moment of the strike, so the ball flight can start with it
export const SwingView = memo(function SwingView({ play, hand, slow, onHit }: { play: number; hand: Hand; slow: boolean; onHit?: () => void }) {
  const { p } = useLook();
  const still = useContext(Still);
  const [w, setW] = useState(W);
  const k = w / W;
  const v = useRef(new Animated.Value(0)).current;
  const [name, setName] = useState(NAMES[0]![1]);
  const hit = useRef(onHit);
  hit.current = onHit;
  const ms = SPAN * 1000 * (slow ? 3 : 1);
  useEffect(() => {
    if (!play) return;
    if (still) {
      v.setValue(BEATS.impact / SPAN);
      setName(NAMES[3]![1]);
      return hit.current?.();
    }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    const ids = NAMES.map(([t, n]) => setTimeout(() => setName(n), (t / SPAN) * ms));
    ids.push(setTimeout(() => hit.current?.(), (BEATS.impact / SPAN) * ms));
    return () => {
      a.stop();
      ids.forEach(clearTimeout);
    };
  }, [play, slow, still]);
  const turn = (deg: number[]) => v.interpolate({ inputRange: at, outputRange: deg.map((d) => `${d}deg`) });
  const shift = v.interpolate({ inputRange: at, outputRange: SWING.map((s) => s.shift * k) });
  const strike = BEATS.impact / SPAN;
  const box = (half: number) => ({ position: "absolute" as const, width: half * 2 * k, height: half * 2 * k });
  const skin = "#e2b08a", shirt = p.accent, dark = "#1d2b3a";
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`A golf swing seen from the front. ${name}.`} onLayout={(e) => setW(e.nativeEvent.layout.width || W)} style={{ height: H * k, borderRadius: radius.lg, overflow: "hidden", backgroundColor: p.surface2 }}>
      <View style={{ flex: 1, transform: [{ scaleX: hand }] }}>
        <Svg width={w} height={H * k} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
          <Rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill={p.fairway} />
          {DOTS.map((d, i) => <Circle key={i} cx={d.x} cy={d.y} r={d.down ? 2 : 1.4} fill={d.down ? p.pin : p.muted} fillOpacity={d.down ? 0.75 : 0.45} />)}
          <Ellipse cx={SHOULDER.x} cy={FLOOR + 5} rx={46} ry={4} fill="#000000" fillOpacity={0.18} />
        </Svg>
        <Animated.View style={{ position: "absolute", left: 0, top: 0, width: w, height: H * k, transform: [{ translateX: shift }] }}>
          <Svg width={w} height={H * k} viewBox={`0 ${-LOW} ${W} ${H}`}>
            <Path d="M168 164L156 206L152 236" stroke={dark} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M188 164L201 206L206 236" stroke={dark} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M144 238h17M199 238h17" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />
            <Path d="M156 98Q178 88 200 98L195 168Q178 174 161 168Z" fill={shirt} stroke={shirt} strokeWidth={6} strokeLinejoin="round" />
            <Path d="M161 166Q178 172 195 166" stroke={dark} strokeWidth={5} fill="none" />
            <Rect x={172} y={80} width={12} height={14} rx={5} fill={skin} />
            <Circle cx={178} cy={68} r={15} fill={skin} />
            <Path d="M162 65a16 16 0 0132 0z" fill={dark} />
            <Line x1={160} y1={65} x2={198} y2={65} stroke={dark} strokeWidth={4} strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <Animated.View style={{ ...box(ARMS + 8), left: (SHOULDER.x - ARMS - 8) * k, top: (SHOULDER.y - ARMS - 8) * k, transform: [{ rotate: turn(SWING.map((s) => s.arms)) }] }}>
          <Svg width={(ARMS + 8) * 2 * k} height={(ARMS + 8) * 2 * k} viewBox={`${-ARMS - 8} ${-ARMS - 8} ${(ARMS + 8) * 2} ${(ARMS + 8) * 2}`}>
            <Path d={`M-17 -2L0 ${ARMS}M17 -2L0 ${ARMS}`} stroke={skin} strokeWidth={8} strokeLinecap="round" />
            <Path d="M-18 -4L-11 20M18 -4L11 20" stroke={shirt} strokeWidth={13} strokeLinecap="round" />
            <Circle cx={0} cy={ARMS} r={6.5} fill="#ffffff" />
          </Svg>
          <Animated.View style={{ ...box(CLUB + 12), left: (ARMS + 8 - CLUB - 12) * k, top: (ARMS + 8 + ARMS - CLUB - 12) * k, transform: [{ rotate: turn(SWING.map((s) => s.wrists)) }] }}>
            <Svg width={(CLUB + 12) * 2 * k} height={(CLUB + 12) * 2 * k} viewBox={`${-CLUB - 12} ${-CLUB - 12} ${(CLUB + 12) * 2} ${(CLUB + 12) * 2}`}>
              <Line x1={0} y1={-8} x2={0} y2={10} stroke={dark} strokeWidth={5} strokeLinecap="round" />
              <Line x1={0} y1={8} x2={0} y2={CLUB - 4} stroke="#8b979d" strokeWidth={2.6} />
              <Path d={`M-2 ${CLUB - 7}L8 ${CLUB - 5}L9 ${CLUB + 1}L-2 ${CLUB + 2}Z`} fill="#5f6c73" stroke="#3a454b" strokeWidth={1} />
            </Svg>
          </Animated.View>
        </Animated.View>
        <Animated.View style={{ position: "absolute", left: (SHOULDER.x + 6) * k, top: (FLOOR - 9) * k, width: 9 * k, height: 9 * k, borderRadius: 9, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#9fb0a9", opacity: v.interpolate({ inputRange: [0, strike + 0.12, strike + 0.13, 1], outputRange: [1, 1, 0, 0] }), transform: [{ translateX: v.interpolate({ inputRange: [0, strike, strike + 0.12, 1], outputRange: [0, 0, 215 * k, 215 * k] }) }, { translateY: v.interpolate({ inputRange: [0, strike, strike + 0.12, 1], outputRange: [0, 0, -62 * k, -62 * k] }) }] }} />
      </View>
      <View pointerEvents="none" style={{ position: "absolute", left: 12, top: 10, right: 12 }}><T size={16} weight="800">{name}</T></View>
      <View pointerEvents="none" style={{ position: "absolute", left: 12, bottom: 6, right: 12 }}><T size={12} weight="600" color={p.ink}>{slow ? "Slowed down three times. Dots are equal times apart." : "Real time: three counts back, one down. Dots are equal times apart."}</T></View>
    </View>
  );
});
