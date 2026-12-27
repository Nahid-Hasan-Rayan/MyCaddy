// NHR - Nahid Hasan Rayan
// Pinpoint.tsx: two round buttons on the map: a precise position on request, and a closer look at what is left of the hole
import React, { memo, useEffect, useRef } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { useApp } from "../state";
import { useSignal } from "../live";
import { T, useLook } from "../ui/kit";
import { Icon, type IconName } from "../ui/icons";
import { show } from "../core/settings";

// NHR: the buttons; while readings come in, the first one says how many and how close they are
export const Pinpoint = memo(function Pinpoint({ onPress, near, onNear }: { onPress: () => void; near: boolean; onNear: (() => void) | null }) {
  const app = useApp();
  const { p } = useLook();
  const pin = useSignal(app.pinning);
  const u = app.settings.units, ms = app.settings.lang === "ms";
  const busy = pin?.state === "looking";
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!busy) return turn.setValue(0);
    const a = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true, isInteraction: false }));
    a.start();
    return () => a.stop();
  }, [busy]);
  const word = !pin ? null : pin.state === "none" ? (ms ? "Tiada isyarat" : "No signal") : pin.within === null ? (ms ? "Mencari" : "Looking") : `GPS ±${Math.max(1, show(pin.within, u))} ${u}`;
  const note = !pin ? "" : pin.state === "done" ? (ms ? "Kedudukan tepat" : "Position set") : ms ? `Bacaan ${pin.n}. Jangan bergerak` : `Reading ${pin.n}. Hold still`;
  const Round = ({ icon, label, press, on, spin }: { icon: IconName; label: string; press: () => void; on?: boolean; spin?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press} hitSlop={4} style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: on ? p.accent : p.surface, elevation: 4, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Animated.View style={spin ? { transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] } : undefined}><Icon name={icon} size={24} color={on ? p.onAccent : p.ink} width={2.3} /></Animated.View>
    </Pressable>
  );
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", right: 12, bottom: 14, alignItems: "flex-end", gap: 10 }}>
      {word ? (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: p.surface, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7, elevation: 4 }}>
          <T size={15} weight="800">{word}</T>
          {pin!.state === "none" ? null : <T size={12} weight="600" muted>{note}</T>}
        </View>
      ) : null}
      {onNear ? <Round icon="zoom" label={near ? "Show the whole hole" : "Show what is left of the hole"} press={onNear} on={near} /> : null}
      <Round icon="target" label={ms ? "Kedudukan tepat" : "Precise position"} press={onPress} on={busy} spin={busy} />
    </View>
  );
});
