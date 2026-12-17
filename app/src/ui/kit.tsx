// NHR - Nahid Hasan Rayan
// kit.tsx: the shared building blocks; 48 dp touch targets, scaled text, theme colours
import React, { createContext, useContext, type ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PALETTES, radius, space, TOUCH, type, type Palette } from "./theme";
import type { ThemeName } from "../core/settings";

interface Look {
  p: Palette;
  scale: number;
}
const LookCtx = createContext<Look>({ p: PALETTES.fairway, scale: 1 });

// NHR: theme provider component
export function ThemeProvider({ theme, scale, children }: { theme: ThemeName; scale: number; children: ReactNode }) {
  return <LookCtx.Provider value={{ p: PALETTES[theme], scale }}>{children}</LookCtx.Provider>;
}
// NHR: use look
export const useLook = () => useContext(LookCtx);

type TProps = { children: ReactNode; style?: StyleProp<TextStyle>; size?: number; weight?: "500" | "600" | "700" | "800"; color?: string; center?: boolean; muted?: boolean; numberOfLines?: number };

// NHR: all text goes through here so text scale and colour stay consistent
export function T({ children, style, size = type.body, weight = "500", color, center, muted, numberOfLines }: TProps) {
  const { p, scale } = useLook();
  return (
    <Text numberOfLines={numberOfLines} maxFontSizeMultiplier={1.6} style={[{ fontSize: size * scale, fontWeight: weight, color: color ?? (muted ? p.muted : p.ink), textAlign: center ? "center" : "left", lineHeight: size * scale * 1.3 }, style]}>
      {children}
    </Text>
  );
}
// NHR: h1
export const H1 = ({ children }: { children: ReactNode }) => <T size={type.h1} weight="800" style={{ marginBottom: space.sm, letterSpacing: -0.5 }}>{children}</T>;
// NHR: h2
export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <T size={type.h2} weight="800" style={[{ marginBottom: space.xs }, style]}>{children}</T>;
// NHR: h3
export const H3 = ({ children }: { children: ReactNode }) => <T size={15} weight="800" style={{ marginTop: space.lg, marginBottom: space.sm }}>{children}</T>;
// NHR: small component
export const Small = ({ children, color, center }: { children: ReactNode; color?: string; center?: boolean }) => <T size={type.small} muted color={color} center={center}>{children}</T>;

// NHR: screen component
export function Screen({ children, scroll = true, footer }: { children: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  const { p } = useLook();
  const body = <View style={{ padding: space.lg, paddingBottom: footer ? 110 : space.xl }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{body}</ScrollView> : body}
      {footer ? <View style={[styles.footer, { backgroundColor: p.bg, borderTopColor: p.line }]}>{footer}</View> : null}
    </View>
  );
}

type BtnKind = "primary" | "alt" | "danger" | "ghost";
// NHR: button component
export function Button({ title, onPress, kind = "primary", disabled, flex, label, busy }: { title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; flex?: number; label?: string; busy?: boolean }) {
  const { p, scale } = useLook();
  const bg = kind === "primary" ? p.accent : kind === "danger" ? p.danger : kind === "alt" ? p.surface2 : "transparent";
  const fg = kind === "primary" ? p.onAccent : kind === "danger" ? "#ffffff" : p.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ disabled: !!disabled }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }], flex }]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontSize: 16 * scale, fontWeight: "800" }}>{title}</Text>}
    </Pressable>
  );
}

// NHR: card component
export function Card({ children, onPress, tone, style }: { children: ReactNode; onPress?: () => void; tone?: "selected" | "warn" | "hero"; style?: StyleProp<ViewStyle> }) {
  const { p } = useLook();
  const border = tone === "selected" ? p.accent : tone === "warn" ? p.danger : p.line;
  const s: StyleProp<ViewStyle> = [styles.card, { backgroundColor: tone === "hero" ? p.accent : p.surface, borderColor: tone === "hero" ? p.accent : border, borderWidth: tone === "selected" ? 2 : 1 }, style];
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s, { opacity: pressed ? 0.9 : 1 }]}>{children}</Pressable> : <View style={s}>{children}</View>;
}

// NHR: seg component
export function Seg<V extends string | number>({ options, value, onChange, label }: { options: [V, string][]; value: V; onChange: (v: V) => void; label?: string }) {
  const { p, scale } = useLook();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.seg}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(v)} style={[styles.segBtn, { backgroundColor: on ? p.accent : p.surface, borderColor: on ? p.accent : p.line }]}>
            <Text style={{ color: on ? p.onAccent : p.ink, fontWeight: "700", fontSize: 14 * scale }}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// NHR: toggle component
export function Toggle({ label, hint, value, onChange, disabled }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { p } = useLook();
  return (
    <View style={[styles.toggle, { borderBottomColor: p.line }]}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <T>{label}</T>
        {hint ? <Small>{hint}</Small> : null}
      </View>
      <Switch accessibilityLabel={label} disabled={disabled} value={value} onValueChange={onChange} trackColor={{ true: p.accent, false: p.line }} />
    </View>
  );
}

// NHR: badge component
export function Badge({ text, tone = "normal" }: { text: string; tone?: "normal" | "warn" | "gold" }) {
  const { p } = useLook();
  const c = tone === "warn" ? p.danger : tone === "gold" ? p.gold : p.accent;
  return (
    <View style={{ alignSelf: "flex-start", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: p.surface2 }}>
      <Text style={{ color: c, fontSize: 12, fontWeight: "800" }}>{text}</Text>
    </View>
  );
}

// NHR: row component
export const Row = ({ children, gap = space.sm, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;

// NHR: sheet component
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { p } = useLook();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: p.surface, paddingBottom: space.lg + bottom }]}>
        <View style={[styles.grab, { backgroundColor: p.line }]} />
        <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: space.lg, marginTop: space.sm },
  card: { borderRadius: 18, padding: 14, marginVertical: space.sm - 2 },
  seg: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginVertical: space.xs },
  segBtn: { minHeight: 42, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  toggle: { flexDirection: "row", alignItems: "center", minHeight: TOUCH + 8, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 6 },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: 4, paddingBottom: space.lg, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: space.sm },
  scrim: { flex: 1, backgroundColor: "rgba(5,8,6,0.5)" },
  sheet: { maxHeight: "88%", borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: space.lg, paddingTop: space.sm },
  grab: { width: 40, height: 5, borderRadius: 3, alignSelf: "center", marginBottom: space.md },
});
