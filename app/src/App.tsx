// NHR - Nahid Hasan Rayan
// App.tsx: root view, header with the safety shield, bottom tabs, alerts and toasts
import React, { useDeferredValue, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppProvider, useApp } from "./state";
import { composePorts } from "./compose";
import { Button, T, ThemeProvider, Toast, ToastCtx, useLook } from "./ui/kit";
import { Icon, Mark } from "./ui/icons";
import { shownName } from "./core/settings";
import { Onboarding } from "./screens/Onboarding";
import { LegalGate } from "./screens/Legal";
import { needsAcceptance } from "./core/legal";
import { Play } from "./screens/Play";
import { Improve } from "./screens/Improve";
import { Caddy } from "./screens/Caddy";
import { Me } from "./screens/Me";
import { Safety } from "./screens/Safety";
import { DemoGuide } from "./screens/DemoGuide";
import { Conversation } from "./screens/Conversation";
import { VoiceGlobal } from "./screens/VoiceGlobal";
import { MicBar } from "./screens/MicBar";
import { MemoryView } from "./screens/MemoryView";
import { LogView } from "./screens/LogView";
import { VoiceSetup } from "./screens/VoiceSetup";
import { VoiceHubProvider, useVoiceHub } from "./voiceHub";

type Tab = "play" | "improve" | "caddy" | "me";
const LABEL: Record<Tab, string> = { play: "Play", improve: "Improve", caddy: "Caddy", me: "Me" };

// NHR: app component
export default function App() {
  const ports = useMemo(composePorts, []);
  return (
    <SafeAreaProvider>
      <AppProvider ports={ports}>
        <VoiceHubProvider>
          <Themed />
        </VoiceHubProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Themed() {
  const { settings, toast } = useApp();
  return (
    <ThemeProvider theme={settings.theme} scale={settings.textScale}>
      <ToastCtx.Provider value={toast}><Shell /></ToastCtx.Provider>
    </ThemeProvider>
  );
}

function Shell() {
  const app = useApp();
  const { p } = useLook();
  const [tab, setTab] = useState<Tab>("play");
  // NHR: the tab bar answers the tap at once, and the screen follows as soon as it is ready
  const shown = useDeferredValue(tab);
  const screen = useMemo(() => (shown === "play" ? <Play /> : shown === "improve" ? <Improve /> : shown === "caddy" ? <Caddy /> : <Me />), [shown]);
  const [safety, setSafety] = useState(false);
  const [voiceSetup, setVoiceSetup] = useState(false);
  const [memory, setMemory] = useState(false);
  const [log, setLog] = useState(false);
  const hub = useVoiceHub();
  // NHR: one tap turns the microphone on and the next turns it off; with "stay on" off, a tap opens the conversation
  const tapMic = () => (!app.settings.voice.stayOn ? hub.setOpen(true) : hub.setLive(!hub.live));
  const { bottom } = useSafeAreaInsets();
  if (!app.ready) return <View style={[styles.fill, { backgroundColor: p.bg, alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={p.accent} /></View>;
  const name = shownName(app.settings);
  const competition = app.round?.handicapRound || app.settings.mode === "competition";
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: p.bg }]} edges={["top", "left", "right"]}>
      <StatusBar style={p.dark ? "light" : "dark"} />
      {!app.settings.onboarded ? (
        <SafeAreaView edges={["bottom"]} style={styles.fill}><Onboarding /></SafeAreaView>
      ) : needsAcceptance(app.settings.legal) ? (
        <SafeAreaView edges={["bottom"]} style={styles.fill}><LegalGate /></SafeAreaView>
      ) : (
        <>
          <View style={styles.header}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <Mark size={26} ink={p.accent} flag={p.pin} />
              <T weight="700" numberOfLines={1} style={{ flex: 1 }}>{app.round && !app.round.ended ? app.course.pack.name.split(" Golf")[0]! : name === "You" ? "MyCaddy" : `Hello, ${name}`}</T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={hub.live ? "Turn the microphone off" : app.settings.voice.handsFree ? `Talk to ${app.settings.caddyName}. Hands-free: say ${app.settings.caddyName}` : `Talk to ${app.settings.caddyName}`} onPress={tapMic} style={({ pressed }) => [styles.round, { backgroundColor: pressed ? p.line : hub.live ? p.accent : p.surface2 }]}>
              <Icon name="mic" size={20} color={hub.live ? p.onAccent : p.ink} width={2.3} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Safety centre" onPress={() => setSafety(true)} style={({ pressed }) => [styles.shield, { backgroundColor: pressed ? p.line : p.surface2 }]}>
              <Icon name="shield" size={19} color={p.ink} width={2.2} />
              <Text maxFontSizeMultiplier={1.3} style={{ color: p.ink, fontWeight: "700", fontSize: 15 }}>Safety</Text>
            </Pressable>
          </View>
          {competition ? <View style={[styles.banner, { backgroundColor: p.ink }]}><Text style={[styles.bannerText, { color: p.bg }]}>{!app.settings.distanceAllowed ? "Competition, scoring only" : app.round?.handicapRound ? "Handicap round, no advice" : "Competition, no advice"}</Text></View> : app.quiet ? <View style={[styles.banner, { backgroundColor: p.surface2 }]}><Text style={[styles.bannerText, { color: p.ink }]}>{app.settings.caddyName} is quiet. Safety alerts still sound.</Text></View> : (app.demo.on && app.round) || app.settings.demoData ? <Pressable accessibilityRole="button" accessibilityLabel={`${[app.demo.on && app.round ? "Demo walk, position is simulated" : "", app.settings.demoData ? "demo data, a sample golfer" : ""].filter(Boolean).join(", ")}. Open the classroom demo guide.`} hitSlop={8} onPress={() => app.setGuide(true)} style={[styles.banner, { backgroundColor: p.surface2 }]}><Text style={[styles.bannerText, { color: p.ink }]}>{[app.demo.on && app.round ? "Demo walk" : "", app.settings.demoData ? "Demo data" : ""].filter(Boolean).join(" and ")}{app.demo.on && app.round ? ", position is simulated" : ", sample golfer"}. Guide</Text></Pressable> : null}
          <View style={styles.fill}>
            {screen}
          </View>
          <MicBar />
          <SafeAreaView edges={["bottom"]} style={[styles.tabs, { borderTopColor: p.line, backgroundColor: p.surface }]}>
            {(Object.keys(LABEL) as Tab[]).map((t) => {
              const on = t === tab;
              return (
                <Pressable key={t} accessibilityRole="tab" aria-selected={on} accessibilityState={{ selected: on }} accessibilityLabel={LABEL[t]} onPress={() => setTab(t)} style={styles.tab}>
                  <View style={{ position: "absolute", top: 0, width: 34, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: on ? p.accent : "transparent" }} />
                  <Icon name={t} size={24} color={on ? p.accent : p.muted} width={on ? 2.5 : 2} />
                  <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontWeight: on ? "700" : "600", color: on ? p.accent : p.muted }}>{LABEL[t]}</Text>
                </Pressable>
              );
            })}
          </SafeAreaView>
        </>
      )}
      <Safety open={safety} onClose={() => setSafety(false)} />
      {app.settings.onboarded ? <><Conversation openLog={() => setLog(true)} /><VoiceGlobal setTab={setTab} openSafety={() => setSafety(true)} openVoiceSetup={() => setVoiceSetup(true)} openMemory={() => setMemory(true)} closeTop={() => { const was = safety || voiceSetup || memory || log; setLog(false); setSafety(false); setVoiceSetup(false); setMemory(false); return was; }} /><MemoryView open={memory} onClose={() => setMemory(false)} onLog={() => { setMemory(false); setLog(true); }} /><LogView open={log} onClose={() => setLog(false)} /><VoiceSetup open={voiceSetup} onClose={() => setVoiceSetup(false)} /></> : null}
      {app.settings.onboarded ? <DemoGuide open={app.guide} onClose={() => app.setGuide(false)} onGo={setTab} /> : null}
      <Modal visible={!!app.alert} transparent animationType="fade" onRequestClose={app.dismiss}>
        <View style={styles.center}>
          <View accessibilityRole="alert" style={[styles.alert, { backgroundColor: p.surface, borderTopColor: p.danger }]}>
            <T size={24} weight="800" color={p.danger}>{app.alert?.title}</T>
            <T size={18} style={{ marginTop: 8 }}>{app.alert?.text}</T>
            <Button style={{ marginTop: 18 }} title="I understand" onPress={app.dismiss} />
          </View>
        </View>
      </Modal>
      <Toast bottom={160 + bottom} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 8, gap: 10 },
  shield: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 999, paddingHorizontal: 16, minHeight: 48 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  banner: { paddingHorizontal: 18, paddingVertical: 8, marginBottom: 8 },
  bannerText: { fontWeight: "700", fontSize: 15 },
  tabs: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 10, paddingBottom: 8, minHeight: 64, gap: 3 },
  center: { flex: 1, backgroundColor: "rgba(4,14,11,0.6)", justifyContent: "center", padding: 18 },
  alert: { borderRadius: 24, padding: 24, borderTopWidth: 10 },
});
