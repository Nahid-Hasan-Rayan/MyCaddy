// NHR - Nahid Hasan Rayan
// kit.tsx: the shared building blocks; 48 dp touch targets, scaled text, theme colours
import React, { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signal, useSignal, type Signal } from "../live";
import { useOnTop } from "./onTop";
import { smooth } from "../core/smooth";
import { useSpokenScroll } from "./spokenScroll";
import { NUMERALS, PALETTES, radius, space, TOUCH, type, type Palette } from "./theme";
import { Icon, Mark, type IconName } from "./icons";
import type { ThemeName } from "../core/settings";

interface Look {
  p: Palette;
  scale: number;
}
const LookCtx = createContext<Look>({ p: PALETTES.fairway, scale: 1 });

// NHR: theme provider component
export function ThemeProvider({ theme, scale, children }: { theme: ThemeName; scale: number; children: ReactNode }) {
  // NHR: one steady value, so text and icons redraw only when the look really changes
  const look = useMemo(() => ({ p: PALETTES[theme], scale }), [theme, scale]);
  return <LookCtx.Provider value={look}>{children}</LookCtx.Provider>;
}
// NHR: use look
export const useLook = () => useContext(LookCtx);

// NHR: the short message at the bottom; its own signal, so showing one does not redraw the screen behind it
export const ToastCtx = createContext<Signal<string>>(signal(""));
// NHR: toast component; sheets show it as well, because a sheet covers the rest of the app
export function Toast({ bottom }: { bottom: number }) {
  const { p } = useLook();
  const text = useSignal(useContext(ToastCtx));
  if (!text) return null;
  return <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.toast, { bottom, backgroundColor: p.ink }]}><Text style={{ color: p.bg, fontWeight: "600", fontSize: 16 }}>{text}</Text></View>;
}

type TProps = { children: ReactNode; style?: StyleProp<TextStyle>; size?: number; weight?: "400" | "500" | "600" | "700" | "800"; color?: string; center?: boolean; muted?: boolean; tight?: boolean; numberOfLines?: number };

// NHR: the phone itself draws this the moment a finger lands, even while the app is still working
const useRipple = (strong?: boolean) => {
  const { p } = useLook();
  return useMemo(() => ({ color: strong ? "rgba(255,255,255,0.28)" : p.dark ? "rgba(255,255,255,0.18)" : "rgba(10,40,30,0.14)", foreground: true }), [strong, p]);
};

// NHR: true while the page this part belongs to is on show; a sheet never stays up over another page
export const OnShow = createContext(true);

// NHR: all text goes through here so text scale and colour stay consistent
export const T = memo(function T({ children, style, size = type.body, weight = "400", color, center, muted, tight, numberOfLines }: TProps) {
  const { p, scale } = useLook();
  return (
    <Text numberOfLines={numberOfLines} maxFontSizeMultiplier={1.6} style={[{ fontSize: size * scale, fontWeight: weight, color: color ?? (muted ? p.muted : p.ink), textAlign: center ? "center" : "left", lineHeight: size * scale * (tight ? 1.15 : 1.35) }, style]}>
      {children}
    </Text>
  );
});
// NHR: numbers in narrow, equal-width figures; the size is capped so three digits always fit
export const Num = memo(function Num({ children, size, color, style, label }: { children: ReactNode; size: number; color?: string; style?: StyleProp<TextStyle>; label?: string }) {
  const { p, scale } = useLook();
  const s = size * Math.min(scale, 1.15);
  return <Text accessibilityLabel={label} maxFontSizeMultiplier={1.15} style={[{ fontFamily: NUMERALS, fontSize: s, lineHeight: s * 1.02, fontWeight: "700", color: color ?? p.ink, fontVariant: ["tabular-nums"], includeFontPadding: false }, style]}>{children}</Text>;
});
// NHR: h1
export const H1 = ({ children, color }: { children: ReactNode; color?: string }) => <T size={type.h1} weight="800" color={color} tight style={{ letterSpacing: -0.8, marginBottom: 2 }}>{children}</T>;
// NHR: h2
export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <T size={type.h2} weight="800" style={[{ letterSpacing: -0.4 }, style]}>{children}</T>;
// NHR: h3
export const H3 = ({ children }: { children: ReactNode }) => <T size={type.body} weight="700" style={{ marginTop: space.xl, marginBottom: space.sm }}>{children}</T>;
// NHR: small component
export const Small = ({ children, color, center, style }: { children: ReactNode; color?: string; center?: boolean; style?: StyleProp<TextStyle> }) => <T size={type.small} muted color={color} center={center} style={style}>{children}</T>;

// NHR: the year the app was made; a later year is added by itself
const FIRST = 2026;
// NHR: the copyright line as text
export const creditYear = (now: number): string => { const y = new Date(now).getFullYear(); return y > FIRST ? `${FIRST}-${y}` : String(FIRST); };

// NHR: the copyright line at the foot of every page; line is the short form for a sheet
export const Credit = memo(function Credit({ line }: { line?: boolean }) {
  const { p } = useLook();
  if (line) return <T size={12} muted center style={{ marginTop: 22 }}>{`© ${creditYear(Date.now())} Nahid Hasan Rayan. Designed and developed by Nahid Hasan Rayan.`}</T>;
  return (
    <View accessible accessibilityLabel={`MyCaddy. Copyright ${creditYear(Date.now())} Nahid Hasan Rayan. Designed and developed by Nahid Hasan Rayan. All rights reserved.`} style={{ alignItems: "center", marginTop: 36, paddingTop: 18, borderTopWidth: 1, borderTopColor: p.line, gap: 3 }}>
      <Mark size={22} ink={p.muted} flag={p.pin} />
      <T size={13} weight="700" muted center>Designed and developed by Nahid Hasan Rayan</T>
      <T size={12} muted center>{`© ${creditYear(Date.now())} Nahid Hasan Rayan. All rights reserved.`}</T>
    </View>
  );
});

// NHR: how far a lifted page reaches over the picture
export const LIFT = 26;
// NHR: lift lays the page over the foot of the picture above it, like a card on a table; bleed is drawn edge to edge, and dock stays in view above the footer buttons
export function Screen({ children, bleed, dock, footer, lift, follow = 0 }: { children: ReactNode; bleed?: ReactNode; dock?: ReactNode; footer?: ReactNode; lift?: boolean; follow?: number }) {
  const { p } = useLook();
  const scroll = useSpokenScroll(true);
  // NHR: a page that grows at the end, such as the conversation, moves to what was just added
  const seen = useRef(follow);
  const grown = (w: number, h: number) => {
    scroll.onContentSizeChange(w, h);
    if (seen.current === follow) return;
    seen.current = follow;
    scroll.ref.current?.scrollToEnd({ animated: true });
  };
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <ScrollView {...scroll} onContentSizeChange={grown} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {bleed}
        <View style={[{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl }, lift && { marginTop: -LIFT, paddingTop: space.xl - 4, borderTopLeftRadius: LIFT, borderTopRightRadius: LIFT, backgroundColor: p.bg }]}>{children}<Credit /></View>
      </ScrollView>
      {dock ? <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>{dock}</View> : null}
      {footer ? <View style={[styles.footer, { backgroundColor: p.bg, borderTopColor: p.line }]}>{footer}</View> : null}
    </View>
  );
}

type BtnKind = "primary" | "alt" | "danger" | "ghost";
// NHR: button component
export function Button({ title, onPress, kind = "primary", disabled, flex, label, busy, icon, style }: { title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; flex?: number; label?: string; busy?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const { p, scale } = useLook();
  const bg = kind === "primary" ? p.accent : kind === "danger" ? p.danger : kind === "alt" ? p.surface2 : "transparent";
  const fg = kind === "primary" ? p.onAccent : kind === "danger" ? (p.dark ? "#1a0503" : "#ffffff") : kind === "alt" ? p.ink : p.accent;
  const ripple = useRipple(kind === "primary" || kind === "danger");
  return (
    <Pressable android_ripple={ripple} accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ disabled: !!disabled }} disabled={disabled || busy} onPress={() => { smooth.note(title); onPress(); }} hitSlop={4}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.975 : 1 }], flex }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{icon ? <Icon name={icon} size={20} color={fg} width={2.4} /> : null}<Text maxFontSizeMultiplier={1.4} style={{ color: fg, fontSize: 17 * scale, fontWeight: "700", textAlign: "center" }}>{title}</Text></>}
    </Pressable>
  );
}

// NHR: a round 48 dp button that holds only an icon
export function IconButton({ name, label, onPress, disabled, tone = "plain" }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; tone?: "plain" | "filled" }) {
  const { p } = useLook();
  const ripple = useRipple();
  return (
    <Pressable android_ripple={ripple} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { smooth.note(`${name} button`); onPress(); }} hitSlop={6} style={({ pressed }) => ({ overflow: "hidden", width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: "center", justifyContent: "center", backgroundColor: tone === "filled" ? p.surface2 : pressed ? p.surface2 : "transparent", opacity: disabled ? 0.3 : 1 })}>
      <Icon name={name} color={p.ink} width={2.4} />
    </Pressable>
  );
}

// NHR: card component
export function Card({ children, onPress, tone, style, label }: { children: ReactNode; onPress?: () => void; tone?: "selected" | "warn" | "hero"; style?: StyleProp<ViewStyle>; label?: string }) {
  const { p } = useLook();
  const ripple = useRipple();
  const s: StyleProp<ViewStyle> = [styles.card, { backgroundColor: tone === "hero" ? p.accent : p.surface, borderColor: tone === "selected" ? p.accent : tone === "warn" ? p.danger : p.surface, borderWidth: tone === "selected" || tone === "warn" ? 2 : 0, elevation: p.dark ? 0 : 1 }, style];
  return onPress ? <Pressable android_ripple={ripple} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s, { opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }]}>{children}</Pressable> : <View style={s}>{children}</View>;
}

// NHR: choice chips; scroll keeps a long list such as the bag on one line
export function Seg<V extends string | number>({ options, value, onChange, label, scroll }: { options: [V, string][]; value: V | null; onChange: (v: V) => void; label?: string; scroll?: boolean }) {
  const { p, scale } = useLook();
  const ripple = useRipple();
  // NHR: in a long row the chosen one is brought into view, also when it was chosen by voice
  const row = useRef<ScrollView>(null);
  const places = useRef(new Map<V, number>());
  useEffect(() => {
    const x = value === null ? undefined : places.current.get(value);
    if (scroll && x !== undefined) row.current?.scrollTo({ x: Math.max(0, x - 60), animated: true });
  }, [value, scroll]);
  const chips = options.map(([v, l]) => {
    const on = v === value;
    return (
      <Pressable key={String(v)} onLayout={scroll ? (e) => { places.current.set(v, e.nativeEvent.layout.x); if (on) row.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 60), animated: false }); } : undefined} android_ripple={ripple} accessibilityRole="radio" aria-checked={on} accessibilityState={{ selected: on, checked: on }} accessibilityLabel={l} onPress={() => onChange(v)} style={[styles.chip, { backgroundColor: on ? p.accent : p.surface, borderColor: on ? p.accent : p.line }]}>
        <Text maxFontSizeMultiplier={1.4} style={{ color: on ? p.onAccent : p.ink, fontWeight: on ? "700" : "500", fontSize: 15 * scale }}>{l}</Text>
      </Pressable>
    );
  });
  if (scroll) return <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={label} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.lg, paddingVertical: 4 }}>{chips}</ScrollView>;
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.seg}>{chips}</View>;
}

// NHR: the pages inside one part of the app: plain words with a line under the open one, quieter than a switch
export function Tabs<V extends string>({ options, value, onChange, label }: { options: [V, string][]; value: V; onChange: (v: V) => void; label: string }) {
  const { p } = useLook();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: "row", gap: 22, marginTop: 6 }}>
      {options.map(([v, l]) => (
        <Pressable key={v} accessibilityRole="radio" aria-checked={v === value} accessibilityState={{ checked: v === value }} accessibilityLabel={l} onPress={() => onChange(v)} hitSlop={8} style={{ minHeight: TOUCH, justifyContent: "center" }}>
          <T weight={v === value ? "700" : "500"} color={v === value ? p.ink : p.muted}>{l}</T>
          <View style={{ height: 3, borderRadius: 2, marginTop: 3, backgroundColor: v === value ? p.accent : "transparent" }} />
        </Pressable>
      ))}
    </View>
  );
}

// NHR: an equal-width switch between two to four views or values
export function Track<V extends string | number>({ options, value, onChange, label }: { options: [V, string][]; value: V; onChange: (v: V) => void; label?: string }) {
  const { p, scale } = useLook();
  const ripple = useRipple();
  const [w, setW] = useState(0);
  const one = w / Math.max(1, options.length);
  const at = Math.max(0, options.findIndex(([v]) => v === value));
  // NHR: the marker glides to the new choice on the drawing thread; the words change at once
  const slide = useRef(new Animated.Value(at)).current;
  useEffect(() => {
    const a = Animated.timing(slide, { toValue: at, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [at]);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, { backgroundColor: p.surface2 }]}>
      <View style={{ flex: 1, flexDirection: "row" }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w && options.some(([v]) => v === value) ? <Animated.View pointerEvents="none" style={[styles.thumb, { width: one, backgroundColor: p.dark ? p.accent : p.surface, transform: [{ translateX: Animated.multiply(slide, one) }] }]} /> : null}
        {options.map(([v, l]) => {
          const on = v === value;
          return (
            <Pressable key={String(v)} android_ripple={ripple} accessibilityRole="radio" aria-checked={on} accessibilityState={{ selected: on, checked: on }} accessibilityLabel={l} onPress={() => onChange(v)} style={styles.trackItem}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: on ? (p.dark ? p.onAccent : p.ink) : p.muted, fontWeight: on ? "700" : "600", fontSize: 15 * Math.min(scale, 1.15) }}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// NHR: a titled list of settings rows on one surface
export function Group({ title, children, note }: { title?: string; children: ReactNode; note?: string }) {
  const { p } = useLook();
  return (
    <View>
      {title ? <H3>{title}</H3> : null}
      <View style={{ backgroundColor: p.surface, borderRadius: radius.md, paddingHorizontal: space.md + 2, paddingVertical: 4 }}>{children}</View>
      {note ? <Small style={{ marginTop: 6 }}>{note}</Small> : null}
    </View>
  );
}

// NHR: one labelled control inside a group
export function Item({ label, hint, children, last }: { label: string; hint?: string; children: ReactNode; last?: boolean }) {
  const { p } = useLook();
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: p.line, gap: 8 }}>
      <View><T weight="600">{label}</T>{hint ? <Small>{hint}</Small> : null}</View>
      {children}
    </View>
  );
}

// NHR: hides the less-used choices behind one line that says what they are set to
export function Fold({ title, summary, children }: { title: string; summary: string; children: ReactNode }) {
  const { p } = useLook();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: radius.md, marginTop: space.lg, paddingHorizontal: space.md + 2 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={open} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: "row", alignItems: "center", minHeight: 64, paddingVertical: 10 }}>
        <View style={{ flex: 1 }}><T weight="700">{title}</T><Small>{summary}</Small></View>
        <Icon name={open ? "up" : "down"} color={p.muted} />
      </Pressable>
      {open ? <View style={{ paddingBottom: 12 }}>{children}</View> : null}
    </View>
  );
}

// NHR: toggle component
export function Toggle({ label, hint, value, onChange, disabled, last }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  const { p } = useLook();
  return (
    <Pressable accessible={false} disabled={disabled} onPress={() => onChange(!value)} style={[styles.toggle, { borderBottomColor: p.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, opacity: disabled ? 0.55 : 1 }]}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <T weight="600">{label}</T>
        {hint ? <Small>{hint}</Small> : null}
      </View>
      <Switch accessibilityLabel={label} disabled={disabled} value={value} onValueChange={onChange} thumbColor={value ? p.onAccent : p.dark ? p.muted : "#ffffff"} trackColor={{ true: p.accent, false: p.dark ? p.line : "#8fa39a" }} {...({ activeThumbColor: p.onAccent } as object)} />
    </Pressable>
  );
}

// NHR: badge component
export function Badge({ text, tone = "normal" }: { text: string; tone?: "normal" | "warn" | "gold" }) {
  const { p } = useLook();
  const c = tone === "warn" ? p.danger : tone === "gold" ? p.gold : p.ink;
  return (
    <View style={{ alignSelf: "flex-start", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: p.surface2 }}>
      <Text maxFontSizeMultiplier={1.4} style={{ color: c, fontSize: 13, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

// NHR: row component
export const Row = ({ children, gap = space.sm, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;

// NHR: Android makes room for the keyboard by itself; an iPhone lays it over the page, so the page is lifted
export const KeyboardRoom = ({ children, offset = 0 }: { children: ReactNode; offset?: number }) => (Platform.OS === "ios" ? <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={offset} style={{ flex: 1 }}>{children}</KeyboardAvoidingView> : <>{children}</>);

// NHR: what stands at the foot of every sheet as well, because a sheet covers the page below it; used by the demo
export const SheetFoot = createContext<ReactNode>(null);

// NHR: sheet component
export function Sheet({ open, onClose, children, page }: { open: boolean; onClose: () => void; children: ReactNode; page?: boolean }) {
  const { p } = useLook();
  const { bottom } = useSafeAreaInsets();
  const shown = useOnTop(useContext(OnShow) && open);
  const scroll = useSpokenScroll(shown);
  const foot = useContext(SheetFoot);
  return (
    <Modal visible={shown} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardRoom>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: p.bg, paddingBottom: space.lg + bottom }]}>
        <View style={[styles.grab, { backgroundColor: p.line }]} />
        <ScrollView {...scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}{page ? <Credit line /> : null}</ScrollView>
        {foot ? <View style={{ marginHorizontal: -space.lg + 6, marginTop: 8, marginBottom: -8 }}>{foot}</View> : null}
      </View>
      </KeyboardRoom>
      <Toast bottom={24 + bottom} />
    </Modal>
  );
}

// NHR: text field style shared by every input
export function useField() {
  const { p, scale } = useLook();
  return { placeholderTextColor: p.muted, style: { fontSize: 17 * scale, color: p.ink, borderWidth: 1, borderColor: p.line, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 52, backgroundColor: p.surface } as const };
}

// NHR: a text box that keeps the words to itself while typing and hands them over after a short pause or on leaving
export function Field({ value, onCommit, label, placeholder, maxLength, style }: { value: string; onCommit: (t: string) => void; label: string; placeholder?: string; maxLength?: number; style?: StyleProp<TextStyle> }) {
  const f = useField();
  const [text, setText] = useState(value);
  const now = useRef({ text, value, onCommit });
  now.current = { text, value, onCommit };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commit = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const n = now.current;
    if (n.text !== n.value) n.onCommit(n.text);
  };
  // NHR: a change made elsewhere, such as by voice, shows here too
  useEffect(() => {
    if (!timer.current) setText(value);
  }, [value]);
  useEffect(() => () => commit(), []);
  return (
    <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={f.placeholderTextColor} value={text} maxLength={maxLength} style={[f.style, style]}
      onChangeText={(t) => {
        setText(t);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(commit, 600);
      }}
      onEndEditing={commit} onBlur={commit} />
  );
}

const styles = StyleSheet.create({
  toast: { position: "absolute", left: 18, right: 18, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  btn: { overflow: "hidden", minHeight: 56, borderRadius: 28, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: space.lg },
  card: { overflow: "hidden", borderRadius: radius.md, padding: space.lg, marginTop: space.sm },
  seg: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { overflow: "hidden", minHeight: TOUCH, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  track: { flexDirection: "row", borderRadius: radius.md, padding: 4 },
  thumb: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: radius.sm + 2, elevation: 1, shadowColor: "#04140e", shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  trackItem: { overflow: "hidden", flex: 1, minHeight: TOUCH, borderRadius: radius.sm + 2, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  toggle: { flexDirection: "row", alignItems: "center", minHeight: TOUCH + 12, paddingVertical: 8 },
  footer: { paddingHorizontal: space.lg, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10 },
  scrim: { flex: 1, backgroundColor: "rgba(4,14,11,0.55)" },
  sheet: { maxHeight: "90%", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: space.lg, paddingTop: space.sm },
  grab: { width: 40, height: 5, borderRadius: 3, alignSelf: "center", marginBottom: space.md },
});
