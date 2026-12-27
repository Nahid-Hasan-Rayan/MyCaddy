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

// NHR: whether a picture may move now. A golfer who taps "again" has asked for it, so that always plays, also on a warm phone or with battery saver; only what would move by itself stays still
export function useMayPlay(play: number): { current: () => boolean } {
  const still = useContext(Still);
  const seen = useRef(play);
  const may = useRef<() => boolean>(() => true);
  may.current = () => {
    const tapped = play !== seen.current;
    seen.current = play;
    return !still || tapped;
  };
  return may;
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

// NHR: how long one breath of the ring takes, and how many are taken before it rests; 0 means for as long as it lasts
const PACE = { listening: [1900, 2], thinking: [900, 0], speaking: [1500, 0] } as const;

// NHR: the caddy's presence: a microphone with one soft ring. While it only listens the ring breathes twice and then rests, so the phone's screen can rest too
export const Orb = memo(function Orb({ phase, size = 64 }: { phase: "idle" | "listening" | "thinking" | "speaking" | "unavailable"; size?: number }) {
  const { p } = useLook();
  const still = useContext(Still);
  const v = useRef(new Animated.Value(0)).current;
  const on = phase !== "idle" && phase !== "unavailable";
  useEffect(() => {
    v.setValue(0);
    if (!on || still) return;
    const [ms, times] = PACE[phase];
    const half = (toValue: number) => Animated.timing(v, { toValue, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false });
    const a = Animated.loop(Animated.sequence([half(1), half(0)]), { iterations: times || -1 });
    a.start();
    return () => a.stop();
  }, [phase, on, still]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {on ? <Animated.View pointerEvents="none" style={{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: p.accent, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.16, 0.3] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.18, 1.36] }) }] }} /> : null}
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: on ? p.accent : p.surface2 }}>
        <Icon name={phase === "speaking" ? "sound" : "mic"} size={size * 0.46} color={on ? p.onAccent : p.ink} width={2.3} />
      </View>
    </View>
  );
});
