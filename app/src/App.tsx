// NHR - Nahid Hasan Rayan
// App.tsx: root view, header with the safety shield, bottom tabs, alerts and toasts
import React, { Activity, memo, useCallback, useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppProvider, Hold, useApp } from "./state";
import { composePorts } from "./compose";
import { Button, KeyboardRoom, OnShow, SheetFoot, T, ThemeProvider, Toast, ToastCtx, useLook } from "./ui/kit";
import { Icon, Mark } from "./ui/icons";
import { useOnTop } from "./ui/onTop";
import { darkScreen, wakeScreen } from "./ui/rest";
import { MotionProvider } from "./ui/motion";
import { RestScreen, touched } from "./screens/RestScreen";
import { BEAT_MS, smooth } from "./core/smooth";
import { caddyLabel, shownName } from "./core/settings";
import { Onboarding } from "./screens/Onboarding";
import { LegalGate } from "./screens/Legal";
import { needsAcceptance } from "./core/legal";
import { Play } from "./screens/Play";
import { Improve } from "./screens/Improve";
import { Caddy } from "./screens/Caddy";
import { Me } from "./screens/Me";
import { Safety } from "./screens/Safety";
import { DemoBar, SceneList, useScenes } from "./screens/DemoBar";
import { Conversation } from "./screens/Conversation";
import { VoiceGlobal } from "./screens/VoiceGlobal";
import { MicBar } from "./screens/MicBar";
import { MemoryView } from "./screens/MemoryView";
import { LogView } from "./screens/LogView";
import { WakeSetup } from "./screens/WakeSetup";
import { VoiceSetup } from "./screens/VoiceSetup";
import { SCENES, stepTo } from "./core/tour";
import { VoiceHubProvider, useVoiceHandlers, useVoiceHub } from "./voiceHub";

type Tab = "play" | "improve" | "caddy" | "me";
const LABEL: Record<Tab, string> = { play: "Play", improve: "Improve", caddy: "Caddy", me: "Me" };

// NHR: app component
export default function App() {
  const [ports] = useState(composePorts);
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
  const { settings, toast, warm } = useApp();
  return (
    <ThemeProvider theme={settings.theme} scale={settings.textScale}>
      <ToastCtx.Provider value={toast}><MotionProvider saver={settings.saver || warm}><Shell /></MotionProvider></ToastCtx.Provider>
    </ThemeProvider>
  );
}

const PAGES: Record<Tab, ReactNode> = { play: <Play />, improve: <Improve />, caddy: <Caddy />, me: <Me /> };
const TABS = Object.keys(LABEL) as Tab[];

// NHR: a page that was opened once is kept, so coming back to it is instant and it is just as it was left;
// NHR: while hidden it does not redraw, and it gives up its voice commands
const Page = memo(function Page({ tab, shown }: { tab: Tab; shown: boolean }) {
  return (
    <Activity mode={shown ? "visible" : "hidden"}>
      <OnShow.Provider value={shown}><Hold shown={shown}><View style={styles.fill}>{PAGES[tab]}</View></Hold></OnShow.Provider>
    </Activity>
  );
});

// NHR: the other pages are made ready one by one once the app has been still for a moment
function useMade(shown: Tab, ready: boolean): Set<Tab> {
  const [made, setMade] = useState<Set<Tab>>(() => new Set([shown]));
  if (!made.has(shown)) setMade(new Set([...made, shown]));
  useEffect(() => {
    if (!ready || made.size === TABS.length) return;
    const id = setTimeout(() => setMade((m) => new Set([...m, TABS.find((t) => !m.has(t)) ?? shown])), 1200);
    return () => clearTimeout(id);
  }, [ready, made]);
  return made;
}

// NHR: watches for moments when the app stands still, only while it is on screen
function useSmooth(ready: boolean) {
  useEffect(() => {
    if (ready) smooth.readyMs = globalThis.performance?.now?.() ?? 0;
  }, [ready]);
  useEffect(() => {
    const id = setInterval(() => smooth.beat(Date.now()), BEAT_MS);
    const sub = AppState.addEventListener("change", () => smooth.rest());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
}

function Shell() {
  const app = useApp();
  const { p } = useLook();
  const [tab, setTab] = useState<Tab>("play");
  // NHR: the tab bar answers the tap at once, and the screen follows as soon as it is ready
  const shown = useDeferredValue(tab);
  const alertUp = useOnTop(!!app.alert, true);
  const inside = app.ready && app.settings.onboarded && !needsAcceptance(app.settings.legal);
  const made = useMade(shown, inside);
  useSmooth(app.ready);
  smooth.page = LABEL[tab];
  const [safety, setSafety] = useState(false);
  const [voiceSetup, setVoiceSetup] = useState(false);
  const [memory, setMemory] = useState(false);
  const [log, setLog] = useState(false);
  const [called, setCalled] = useState(false);
  const hub = useVoiceHub();
  const closeTop = () => { const was = safety || voiceSetup || memory || log || called; setCalled(false); setLog(false); setSafety(false); setVoiceSetup(false); setMemory(false); return was; };
  const scenes = useScenes(setTab, closeTop);
  const ms0 = app.settings.lang === "ms";
  useVoiceHandlers({
    screen: (c) => {
      if (!c.on) return (darkScreen(), ms0 ? "Skrin digelapkan." : "Going dark.");
      wakeScreen();
      return ms0 ? "Skrin dihidupkan." : "The screen is on.";
    },
    scene: async (c) => {
      if (c.to === "start") return (void scenes.start(), ms0 ? "Mod demo." : "Demo mode.");
      if (app.tour === null) return ms0 ? "Mod demo tidak dibuka." : "Demo mode is not open.";
      if (c.to === "end") return (await scenes.finish(), ms0 ? "Demo tamat." : "The demo is finished.");
      const n = typeof c.to === "number" ? c.to : stepTo(app.tour, c.to === "next" ? 1 : -1);
      scenes.go(n);
      return `${SCENES[n]!.title}.`;
    },
  });
  const listScenes = useCallback(() => app.setGuide(true), [app.setGuide]);
  const bar = useMemo(() => (app.tour === null ? null : <DemoBar scenes={scenes} onList={listScenes} />), [app.tour === null, scenes.go, listScenes]);
  // NHR: one tap turns the microphone on and the next turns it off; with "stay on" off, a tap opens the conversation
  const tapMic = () => (!app.settings.voice.stayOn ? hub.setOpen(true) : hub.setLive(!hub.live));
  const { bottom, top } = useSafeAreaInsets();
  const ms = app.settings.lang === "ms";
  // NHR: a tapped answer cuts the question short, like a spoken one
  const answerSky = (r: { text: string; facts: number[] }) => {
    app.stopSpeaking();
    app.outbox.send({ type: "safety_alert", text: r.text, facts: r.facts }, app.outCtx());
    // NHR: the bar shows what is being said; with speech off a short note does
    if (!app.settings.speak) app.flash(r.text);
  };
  if (!app.ready) return <View style={[styles.fill, { backgroundColor: p.bg, alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={p.accent} /></View>;
  const name = shownName(app.settings);
  const competition = app.round?.handicapRound || app.settings.mode === "competition";
  return (
    <SheetFoot.Provider value={bar}>
    <View style={styles.fill} onTouchStart={touched}>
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
          {competition ? <View style={[styles.banner, { backgroundColor: p.ink }]}><Text style={[styles.bannerText, { color: p.bg }]}>{!app.settings.distanceAllowed ? "Competition, scoring only" : app.round?.handicapRound ? "Handicap round, no advice" : "Competition, no advice"}</Text></View> : app.quiet ? <View style={[styles.banner, { backgroundColor: p.surface2 }]}><Text style={[styles.bannerText, { color: p.ink }]}>{caddyLabel(app.settings)} is quiet. Safety alerts still sound.</Text></View> : app.tour === null && ((app.demo.on && app.round) || app.settings.demoData) ? <Pressable accessibilityRole="button" accessibilityLabel={`${[app.demo.on && app.round ? "Demo walk, position is simulated" : "", app.settings.demoData ? "demo data, a sample golfer" : ""].filter(Boolean).join(", ")}. Open demo mode.`} hitSlop={8} onPress={() => app.setGuide(true)} style={[styles.banner, { backgroundColor: p.surface2 }]}><Text style={[styles.bannerText, { color: p.ink }]}>{app.demo.assumed !== "no" && app.round ? (app.demo.assumed === "away" ? (ms ? "Jauh dari padang. Bermula di tee, ikut langkah anda" : "Away from the course. You start on the tee, and your steps move you") : ms ? "Belum ada GPS. Bermula di tee" : "No GPS yet. You start on the tee") : [app.demo.on && app.round ? "Demo walk" : "", app.settings.demoData ? "Demo data" : ""].filter(Boolean).join(" and ")}{app.demo.on && app.round ? ", position is simulated" : ", sample golfer"}. Guide</Text></Pressable> : null}
          <KeyboardRoom offset={top}>
          <View style={styles.fill}>
            {TABS.filter((t) => made.has(t)).map((t) => <Page key={t} tab={t} shown={t === shown} />)}
          </View>
          {bar}
          <MicBar onTeach={() => setCalled(true)} />
          </KeyboardRoom>
          <SafeAreaView edges={["bottom"]} style={[styles.tabs, { borderTopColor: p.line, backgroundColor: p.surface }]}>
            {TABS.map((t) => {
              const on = t === tab;
              return (
                <Pressable key={t} accessibilityRole="tab" aria-selected={on} accessibilityState={{ selected: on }} accessibilityLabel={LABEL[t]} android_ripple={{ color: p.dark ? "rgba(255,255,255,0.14)" : "rgba(10,40,30,0.10)", radius: 44 }} onPress={() => { smooth.note(`${LABEL[t]} tab`); setTab(t); }} style={styles.tab}>
                  <View style={styles.pill}><View style={[styles.pillBack, { backgroundColor: p.accent, opacity: on ? 1 : 0 }]} /><View style={{ zIndex: 1 }}><Icon name={t} size={22} color={on ? p.onAccent : p.muted} width={on ? 2.5 : 2} /></View></View>
                  <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontWeight: on ? "700" : "600", color: on ? p.accent : p.muted }}>{LABEL[t]}</Text>
                </Pressable>
              );
            })}
          </SafeAreaView>
        </>
      )}
      <Safety open={safety} onClose={() => setSafety(false)} />
      {app.settings.onboarded ? <><Conversation openLog={() => setLog(true)} /><VoiceGlobal setTab={setTab} openSafety={() => setSafety(true)} openVoiceSetup={() => setVoiceSetup(true)} openMemory={() => setMemory(true)} openName={() => setCalled(true)} closeTop={closeTop} /><MemoryView open={memory} onClose={() => setMemory(false)} onLog={() => { setMemory(false); setLog(true); }} /><LogView open={log} onClose={() => setLog(false)} /><WakeSetup open={called} onClose={() => setCalled(false)} /><VoiceSetup open={voiceSetup} onClose={() => setVoiceSetup(false)} /></> : null}
      {app.settings.onboarded ? <SceneList open={app.guide} onClose={() => app.setGuide(false)} scenes={scenes} /> : null}
      <Modal visible={alertUp} transparent animationType="fade" onRequestClose={app.dismiss}>
        <View style={styles.center}>
          <View accessibilityRole="alert" style={[styles.alert, { backgroundColor: p.surface, borderTopColor: p.danger }]}>
            <T size={24} weight="800" color={p.danger}>{app.alert?.title}</T>
            <T size={18} style={{ marginTop: 8 }}>{app.alert?.text}</T>
            {app.alert?.sky ? (
              <>
                <Button style={{ marginTop: 18 }} kind="danger" title={ms ? "Kami masuk sekarang" : "Going in now"} onPress={() => answerSky(app.watch.real())} />
                <Button style={{ marginTop: 10 }} kind="alt" title={ms ? "Semua okay, teruskan" : "All good, carry on"} onPress={() => answerSky(app.watch.fine())} />
              </>
            ) : <Button style={{ marginTop: 18 }} title="I understand" onPress={app.dismiss} />}
          </View>
          {bar ? <View style={{ position: "absolute", left: 0, right: 0, bottom: 74 + bottom }}>{bar}</View> : null}
        </View>
      </Modal>
      <Toast bottom={160 + bottom} />
    </SafeAreaView>
    {inside ? <RestScreen sheet={safety || voiceSetup || memory || log || called || app.guide || app.tour !== null} /> : null}
    </View>
    </SheetFoot.Provider>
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
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 8, paddingBottom: 8, minHeight: 66, gap: 3 },
  pill: { width: 58, height: 32, alignItems: "center", justifyContent: "center" },
  // NHR: always drawn and only faded, because Android forgets round corners on a colour that appears later
  pillBack: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 16 },
  center: { flex: 1, backgroundColor: "rgba(4,14,11,0.6)", justifyContent: "center", padding: 18 },
  alert: { borderRadius: 24, padding: 24, borderTopWidth: 10 },
});
