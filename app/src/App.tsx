// NHR - Nahid Hasan Rayan
// App.tsx: root view, header with the safety shield, bottom tabs, alerts and toasts
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Svg, { Path } from "react-native-svg";
import { AppProvider, useApp } from "./state";
import { composePorts } from "./compose";
import { Button, T, ThemeProvider, useLook, Small } from "./ui/kit";
import { Onboarding } from "./screens/Onboarding";
import { Play } from "./screens/Play";
import { Improve } from "./screens/Improve";
import { Caddy } from "./screens/Caddy";
import { Me } from "./screens/Me";
import { Safety } from "./screens/Safety";

type Tab = "play" | "improve" | "caddy" | "me";
const ICONS: Record<Tab, string> = {
  play: "M7 21V3l11 5-11 5",
  improve: "M3 17l6-6 4 4 8-8M15 7h6v6",
  caddy: "M4 5h16v10H9l-5 4z",
  me: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6",
};
const LABEL: Record<Tab, string> = { play: "Play", improve: "Improve", caddy: "Caddy", me: "Me" };

// NHR: app component
export default function App() {
  const ports = useMemo(composePorts, []);
  return (
    <SafeAreaProvider>
      <AppProvider ports={ports}>
        <Themed />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Themed() {
  const { settings } = useApp();
  return (
    <ThemeProvider theme={settings.theme} scale={settings.textScale}>
      <Shell />
    </ThemeProvider>
  );
}

function Shell() {
  const app = useApp();
  const { p } = useLook();
  const [tab, setTab] = useState<Tab>("play");
  const [safety, setSafety] = useState(false);
  const { bottom } = useSafeAreaInsets();
  if (!app.ready) return <View style={[styles.fill, { backgroundColor: p.bg, alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={p.accent} /></View>;
  const competition = app.round?.handicapRound || app.settings.mode === "competition";
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: p.bg }]} edges={["top", "left", "right"]}>
      <StatusBar style={p.dark ? "light" : "dark"} />
      {!app.settings.onboarded ? (
        <SafeAreaView edges={["bottom"]} style={styles.fill}><Onboarding /></SafeAreaView>
      ) : (
        <>
          <View style={styles.header}>
            <Small>{app.round && !app.round.ended ? `${app.course.pack.name.split(" ").slice(0, 2).join(" ")} · hole ${app.round.current}` : `Hi, ${app.settings.identity.useAlias && app.settings.identity.alias ? app.settings.identity.alias : "golfer"}`}</Small>
            <Pressable accessibilityRole="button" accessibilityLabel="Safety centre" onPress={() => setSafety(true)} style={[styles.shield, { borderColor: p.line, backgroundColor: p.surface }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" stroke={p.accent} strokeWidth={2.4} fill="none" /></Svg>
              <Text style={{ color: p.accent, fontWeight: "800", fontSize: 13 }}>Safety</Text>
            </Pressable>
          </View>
          {competition ? <View style={[styles.banner, { backgroundColor: p.danger }]}><Text style={styles.bannerText}>{!app.settings.distanceAllowed ? "Competition: scoring only" : app.round?.handicapRound ? "Handicap round: no advice" : "Competition: no advice"}</Text></View> : app.quiet ? <View style={[styles.banner, { backgroundColor: "#2b3430" }]}><Text style={styles.bannerText}>{app.settings.caddyName} is quiet. Safety alerts still sound.</Text></View> : app.demo.on && app.round ? <View style={[styles.banner, { backgroundColor: p.gold }]}><Text style={styles.bannerText}>Demo mode: simulated GPS</Text></View> : null}
          <View style={styles.fill}>
            {tab === "play" && <Play />}
            {tab === "improve" && <Improve />}
            {tab === "caddy" && <Caddy />}
            {tab === "me" && <Me />}
          </View>
          <SafeAreaView edges={["bottom"]} style={[styles.tabs, { borderTopColor: p.line, backgroundColor: p.surface }]}>
            {(Object.keys(LABEL) as Tab[]).map((t) => {
              const on = t === tab;
              return (
                <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={LABEL[t]} onPress={() => setTab(t)} style={styles.tab}>
                  <View style={[styles.pill, on && { backgroundColor: p.surface2 }]}>
                    <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={ICONS[t]} stroke={on ? p.accent : p.muted} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: on ? p.accent : p.muted }}>{LABEL[t]}</Text>
                </Pressable>
              );
            })}
          </SafeAreaView>
        </>
      )}
      <Safety open={safety} onClose={() => setSafety(false)} />
      <Modal visible={!!app.alert} transparent animationType="fade" onRequestClose={app.dismiss}>
        <View style={styles.center}>
          <View accessibilityRole="alert" style={[styles.alert, { backgroundColor: p.surface, borderTopColor: p.danger }]}>
            <T size={24} weight="800" color={p.danger}>{app.alert?.title}</T>
            <T size={18} style={{ marginTop: 8 }}>{app.alert?.text}</T>
            <Small>Safety alerts sound even when the caddy is quiet.</Small>
            <Button title="Understood" onPress={app.dismiss} />
          </View>
        </View>
      </Modal>
      {app.toast ? <View pointerEvents="none" style={[styles.toast, { bottom: 160 + bottom }]}><Text style={{ color: "#fff", fontWeight: "600" }}>{app.toast}</Text></View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 6 },
  shield: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, minHeight: 40 },
  banner: { paddingHorizontal: 18, paddingVertical: 7 },
  bannerText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  tabs: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: "center", paddingTop: 8, paddingBottom: 6, minHeight: 60, gap: 2 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 2 },
  center: { flex: 1, backgroundColor: "rgba(5,8,6,0.55)", justifyContent: "center", padding: 18 },
  alert: { borderRadius: 22, padding: 20, borderTopWidth: 8 },
  toast: { position: "absolute", left: 16, right: 16, backgroundColor: "#111611", borderRadius: 14, padding: 12 },
});
