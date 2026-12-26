// NHR - Nahid Hasan Rayan
// SwingView.tsx: the swing from the front at tour tempo: pictures drawn ahead of time by tools/swing, shown on the phone's drawing thread
import React, { memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Image, View } from "react-native";
import Svg, { Circle, LinearGradient, Defs, Rect, Stop } from "react-native-svg";
import { Still } from "../ui/motion";
import { OnShow, T } from "../ui/kit";
import { radius } from "../ui/theme";
import { BEATS, SWING, type Hand } from "../core/lab";
import { COLUMNS, HEAD_PATH, ROWS, SWING_TIMES } from "../core/swingFrames";

const W = 380;
const H = 300;
const SPAN = SWING[SWING.length - 1]!.t;
const NAMES: [number, string][] = [[0, "Set up"], [BEATS.back, "Turn back, slowly"], [BEATS.top, "Start down from the hips"], [BEATS.impact - 0.05, "Strike: arms and club in line"], [BEATS.impact + 0.16, "Hold the finish"]];

// NHR: which picture is on show at each moment: every picture stays until the next one begins
const STEPS = (() => {
  const at: number[] = [0], cell: number[] = [0];
  SWING_TIMES.forEach((t, i) => {
    if (!i) return;
    const s = t / SPAN;
    at.push(s - 1e-5, s);
    cell.push(i - 1, i);
  });
  at.push(1);
  cell.push(SWING_TIMES.length - 1);
  return { at, cell };
})();
// NHR: swing view; onHit is called at the moment of the strike, so the ball flight can start with it
export const SwingView = memo(function SwingView({ play, hand, slow, onHit }: { play: number; hand: Hand; slow: boolean; onHit?: () => void }) {
  const still = useContext(Still);
  const shown = useContext(OnShow);
  const [w, setW] = useState(W);
  const k = w / W, h = H * k;
  const v = useRef(new Animated.Value(0)).current;
  const [name, setName] = useState(NAMES[0]![1]);
  // NHR: the large sheet of pictures is in memory only after the first swing was asked for, and only while this page is on show
  const [ready, setReady] = useState(false);
  const hit = useRef(onHit);
  hit.current = onHit;
  const ms = SPAN * 1000 * (slow ? 3 : 1);
  const wanted = play > 0 && shown;
  useEffect(() => {
    if (!shown) setReady(false);
  }, [shown]);
  useEffect(() => {
    if (!play || !ready) return;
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
  }, [play, slow, still, ready]);
  const move = useMemo(() => ({
    x: v.interpolate({ inputRange: STEPS.at, outputRange: STEPS.cell.map((c) => -(c % COLUMNS) * w) }),
    y: v.interpolate({ inputRange: STEPS.at, outputRange: STEPS.cell.map((c) => -Math.floor(c / COLUMNS) * h) }),
  }), [v, w, h]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`A golf swing seen from the front. ${name}.`} onLayout={(e) => setW(e.nativeEvent.layout.width || W)} style={{ height: h, borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#4f8a4a" }}>
      <View style={{ width: w, height: h, overflow: "hidden", transform: [{ scaleX: hand }] }}>
        <Image fadeDuration={0} source={require("../../assets/swing/still.webp")} style={{ position: "absolute", width: w, height: h }} />
        {wanted ? <Animated.Image fadeDuration={0} onLoad={() => setReady(true)} source={require("../../assets/swing/swing.webp")} style={{ position: "absolute", left: 0, top: 0, width: w * COLUMNS, height: h * ROWS, opacity: ready ? 1 : 0, transform: [{ translateX: move.x }, { translateY: move.y }] }} /> : null}
        <Svg width={w} height={h} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
          <Defs><LinearGradient id="swtop" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0b1f18" stopOpacity="0.5" /><Stop offset="1" stopColor="#0b1f18" stopOpacity="0" /></LinearGradient></Defs>
          <Rect x={0} y={0} width={W} height={74} fill="url(#swtop)" />
          {HEAD_PATH.map(([x, y, t], i) => <Circle key={i} cx={x * W} cy={y * H} r={t > BEATS.top ? 1.7 : 1.2} fill={t > BEATS.top ? "#ffd27a" : "#ffffff"} fillOpacity={t > BEATS.top ? 0.85 : 0.5} />)}
        </Svg>
      </View>
      <View pointerEvents="none" style={{ position: "absolute", left: 14, top: 11, right: 14 }}><T size={16} weight="800" color="#ffffff">{name}</T></View>
      <View pointerEvents="none" style={{ position: "absolute", left: 10, bottom: 8, backgroundColor: "rgba(6,20,26,0.55)", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}><T size={11} numberOfLines={1} weight="600" color="#ffffff">{slow ? "Slowed 3 times" : "Real time"}</T></View>
    </View>
  );
});
