// NHR - Nahid Hasan Rayan
// ThemePicker.tsx: the five looks, each shown as a small hole in its own colours
import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import { useApp } from "../state";
import { THEMES } from "../core/settings";
import { PALETTES, radius, space, THEME_LABEL } from "./theme";
import { T, useLook } from "./kit";

// NHR: theme picker component
export function ThemePicker() {
  const app = useApp();
  const { p } = useLook();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: 12, paddingHorizontal: space.lg }}>
      {THEMES.map((t) => {
        const c = PALETTES[t];
        const on = app.settings.theme === t;
        return (
          <Pressable key={t} accessibilityRole="radio" aria-checked={on} accessibilityState={{ selected: on }} accessibilityLabel={THEME_LABEL[t]} onPress={() => void app.update({ theme: t })} style={{ width: 96 }}>
            <View style={{ height: 116, borderRadius: radius.md, overflow: "hidden", borderWidth: 3, borderColor: on ? p.accent : p.line, backgroundColor: c.bg }}>
              <Svg width="100%" height="100%" viewBox="0 0 90 110">
                <Rect x={0} y={0} width={90} height={72} fill={c.rough} />
                <Path d="M30 78C30 50 62 52 58 18" stroke={c.fairway} strokeWidth={15} strokeLinecap="round" fill="none" />
                <Ellipse cx={58} cy={19} rx={13} ry={9} fill={c.green} />
                <Circle cx={30} cy={60} r={5} fill={c.accent} stroke={c.surface} strokeWidth={2} />
                <Path d="M58 19V5l9 3.5-9 3.5" stroke={c.pin} strokeWidth={2} fill={c.pin} />
                <Rect x={0} y={72} width={90} height={38} fill={c.bg} />
                <Rect x={10} y={82} width={70} height={17} rx={5} fill={c.accent} />
              </Svg>
            </View>
            <T size={14} weight={on ? "700" : "500"} center style={{ marginTop: 6 }}>{THEME_LABEL[t]}</T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
