// NHR - Nahid Hasan Rayan
// Slider.tsx: a small dependency-free slider for the demo walk
import React, { useState } from "react";
import { PanResponder, View, type LayoutChangeEvent } from "react-native";
import { useLook } from "../ui/kit";

// NHR: slider screen
export default function Slider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { p } = useLook();
  const [w, setW] = useState(1);
  const [v, setV] = useState(value);
  const set = (x: number) => {
    const k = Math.max(0, Math.min(0.97, x / w));
    setV(k);
    onChange(k);
  };
  const pan = PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: (e) => set(e.nativeEvent.locationX), onPanResponderMove: (e) => set(e.nativeEvent.locationX) });
  return (
    <View accessibilityRole="adjustable" accessibilityLabel="Walk along the hole" accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers} style={{ height: 52, justifyContent: "center" }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: p.surface2 }} />
      <View style={{ position: "absolute", left: 0, width: `${v * 100}%`, height: 8, borderRadius: 4, backgroundColor: p.accent }} />
      <View style={{ position: "absolute", left: Math.max(0, Math.min(w - 28, v * w - 14)), width: 28, height: 28, borderRadius: 14, backgroundColor: p.accent, borderWidth: 3, borderColor: p.surface }} />
    </View>
  );
}
