// NHR - Nahid Hasan Rayan
// Slider.tsx: a small dependency-free slider for the demo walk
import React, { useRef, useState } from "react";
import { PanResponder, View, type LayoutChangeEvent } from "react-native";
import { useLook } from "../ui/kit";

// NHR: slider screen; it follows the finger from where it landed, and the page does not scroll while it is held
export default function Slider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { p } = useLook();
  const [w, setW] = useState(1);
  const [v, setV] = useState(value);
  const now = useRef({ w, onChange, from: 0 });
  now.current.w = w;
  now.current.onChange = onChange;
  const set = (x: number) => {
    if (!Number.isFinite(x)) return;
    const k = Math.max(0, Math.min(0.97, x / now.current.w));
    setV(k);
    now.current.onChange(k);
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      now.current.from = e.nativeEvent.locationX;
      set(e.nativeEvent.locationX);
    },
    onPanResponderMove: (_e, g) => set(now.current.from + g.dx),
  })).current;
  return (
    <View accessibilityRole="adjustable" accessibilityLabel="Walk along the hole" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => set((v + (e.nativeEvent.actionName === "increment" ? 0.1 : -0.1)) * w)} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers} style={{ height: 52, justifyContent: "center" }}>
      <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: p.surface2 }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 0, width: `${v * 100}%`, height: 8, borderRadius: 4, backgroundColor: p.accent }} />
      <View pointerEvents="none" style={{ position: "absolute", left: Math.max(0, Math.min(w - 28, v * w - 14)), width: 28, height: 28, borderRadius: 14, backgroundColor: p.accent, borderWidth: 3, borderColor: p.surface }} />
    </View>
  );
}
