// NHR - Nahid Hasan Rayan
// motion.tsx: the few things that move; all of it runs on the phone's drawing thread, and stops for reduced motion or battery saver
import React, { createContext, memo, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, View, type StyleProp, type ViewStyle } from "react-native";
import { Icon } from "./icons";
import { useLook } from "./kit";

// NHR: true when nothing should move
export const Still = createContext(false);

// NHR: still is true when the golfer asked the phone for less motion, or switched battery saver on
export function MotionProvider({ saver, children }: { saver: boolean; children: ReactNode }) {
  const [less, setLess] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setLess).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setLess);
    return () => sub?.remove();
  }, []);
  return <Still.Provider value={saver || less}>{children}</Still.Provider>;
}

// NHR: a new answer rises into place once
export function Rise({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useContext(Still);
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    const a = Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

const RINGS = [0, 1];
// NHR: how fast the rings leave the microphone: calm while listening, quicker while thinking, steady while talking
const PACE = { listening: 2400, thinking: 1100, speaking: 1700 } as const;

// NHR: the caddy's presence: a microphone with soft rings that show at a glance what it is doing
export const Orb = memo(function Orb({ phase, size = 64 }: { phase: "idle" | "listening" | "thinking" | "speaking" | "unavailable"; size?: number }) {
  const { p } = useLook();
  const still = useContext(Still);
  const v = useRef(new Animated.Value(0)).current;
  const pace = phase === "idle" || phase === "unavailable" ? 0 : PACE[phase];
  useEffect(() => {
    v.setValue(0);
    if (!pace || still) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: pace, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [pace, still]);
  const on = pace > 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {on && !still ? RINGS.map((k) => {
        const at = [0, 0.5, 0.5001, 1];
        const grow = k ? [1.3, 1.6, 1, 1.3] : [1, 1.3, 1.3, 1.6];
        const fade = k ? [0.18, 0, 0.36, 0.18] : [0.36, 0.18, 0.18, 0];
        return <Animated.View key={k} pointerEvents="none" style={{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: p.accent, opacity: v.interpolate({ inputRange: at, outputRange: fade }), transform: [{ scale: v.interpolate({ inputRange: at, outputRange: grow }) }] }} />;
      }) : null}
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: on ? p.accent : p.surface2 }}>
        <Icon name={phase === "speaking" ? "sound" : "mic"} size={size * 0.46} color={on ? p.onAccent : p.ink} width={2.3} />
      </View>
    </View>
  );
});
