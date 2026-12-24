// NHR - Nahid Hasan Rayan
// MicBar.tsx: shows whenever the microphone is open: talking with the caddy, or waiting for its name; and offers the name once
import React from "react";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { useSignal } from "../live";
import { useVoiceHub, useVoiceStatus } from "../voiceHub";
import { Icon } from "../ui/icons";
import { Orb } from "../ui/motion";
import { whyText } from "../core/listen";
import { Button, Row, Small, T, useLook } from "../ui/kit";

// NHR: always on show while the microphone is open, so nobody nearby is listened to without a sign
export function MicBar({ onTeach }: { onTeach: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { phase, line } = useVoiceStatus();
  const waiting = useSignal(hub.waiting);
  const talking = useSignal(app.talking);
  const { p } = useLook();
  const v = app.settings.voice;
  const name = app.settings.caddyName;
  const call = `Hey ${name}`;
  const ms = app.settings.lang === "ms";
  const set = (x: Partial<typeof v>) => void app.update((s) => ({ voice: { ...s.voice, ...x } }));
  // NHR: whoever starts the caddy talking, one tap anywhere on this bar makes it stop
  if (talking) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={ms ? "Berhenti bercakap" : "Stop talking"} onPress={() => (app.haptic(), app.stopSpeaking())} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 8, paddingRight: 6, paddingVertical: 6, marginHorizontal: 10, marginBottom: 8, borderRadius: 32, backgroundColor: p.surface2, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 48, alignItems: "center" }}><Orb phase="speaking" size={34} /></View>
        <View style={{ flex: 1 }}>
          <T size={14} weight="700">{name}</T>
          <T size={15} numberOfLines={2}>{app.saying()}</T>
        </View>
        <View style={{ minHeight: 52, minWidth: 84, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: p.danger }}>
          <T size={17} weight="700" color={p.dark ? "#1a0503" : "#ffffff"}>{ms ? "Henti" : "Stop"}</T>
        </View>
      </Pressable>
    );
  }
  if (!hub.live && !v.handsFree) {
    if (v.wakeAsked || !app.mic) return null;
    return (
      <View style={{ marginHorizontal: 10, marginBottom: 8, padding: 14, borderRadius: 20, backgroundColor: p.surface2 }}>
        <T weight="700">{ms ? `Panggil "${call}" untuk bercakap?` : `Say "${call}" to start talking?`}</T>
        <Small>{ms ? "Mikrofon mendengar nama itu semasa aplikasi dibuka. Perkataan lain dibuang, dan tiada bunyi disimpan. Guna lebih bateri." : "The microphone listens for the name while the app is open. Other words are dropped and no sound is kept. Uses more battery."}</Small>
        <Row style={{ marginTop: 10 }}>
          <Button flex={1} kind="alt" title={ms ? "Tidak" : "Not now"} onPress={() => set({ wakeAsked: true })} />
          <Button flex={1.4} title={ms ? "Hidupkan" : "Turn on"} onPress={() => { set({ handsFree: true, wakeAsked: true }); onTeach(); }} />
        </Row>
      </View>
    );
  }
  if (!hub.live && waiting === "off") return null;
  const open = waiting === "waiting" || waiting === "called";
  const word = hub.live
    ? phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "speaking" ? name : ms ? "Mikrofon hidup" : "Microphone on"
    : waiting === "called" ? (ms ? "Ya, saya dengar" : "Yes, listening") : open ? (ms ? `Kata "${call}"` : `Say "${call}"`) : ms ? "Suara tidak berfungsi" : "Voice is not working";
  const text = hub.live ? line || (ms ? "Tanya apa-apa, atau minta apa-apa." : "Ask me anything.") : open ? (ms ? `Contoh "${call}, berapa jauh?"` : `For example "${call}, how far?"`) : whyText(waiting);
  // NHR: Off ends the talk first; while only waiting, it switches the waiting off as well
  const off = () => {
    if (hub.live) return hub.setLive(false);
    set({ handsFree: false });
    app.flash(ms ? "Dimatikan. Hidupkan semula di Saya, Suara." : "Off. Turn it on again in Me, under Voice.");
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 8, paddingRight: 10, paddingVertical: hub.live ? 6 : 2, marginHorizontal: 10, marginBottom: 8, borderRadius: 32, overflow: "hidden", backgroundColor: p.surface2 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={hub.live ? `${word}. ${text} Open the conversation.` : `${word}. ${text} Tap to talk.`} onPress={() => (hub.live ? hub.setOpen(true) : hub.setLive(true))} style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 48, alignItems: "center" }}><Orb phase={hub.live ? (phase === "idle" ? "listening" : phase) : waiting === "called" ? "listening" : "idle"} size={hub.live || waiting === "called" ? 34 : 30} /></View>
        <View style={{ flex: 1 }}>
          <T size={14} weight="700">{word}</T>
          <T size={hub.live ? 15 : 14} muted={!hub.live} numberOfLines={2}>{text}</T>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={ms ? `Mula semula ${name}` : `Restart ${name}`} onPress={() => (app.haptic(), hub.wake("Restart"))} style={{ minHeight: 48, minWidth: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: p.surface }}>
        <Icon name="refresh" size={22} color={p.ink} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={hub.live ? "Turn the microphone off" : `Stop waiting for ${name}`} onPress={off} style={{ minHeight: 48, minWidth: 64, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: p.surface }}>
        <T size={15} weight="700">{ms ? "Mati" : "Off"}</T>
      </Pressable>
    </View>
  );
}
