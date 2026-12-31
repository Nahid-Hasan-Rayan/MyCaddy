// NHR - Nahid Hasan Rayan
// MicBar.tsx: shows whenever the microphone is open: talking with the caddy, or waiting for its name; and offers the name once
import React from "react";
import { SCENES } from "../core/tour";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { useSignal } from "../live";
import { useVoiceHub, useVoiceStatus } from "../voiceHub";
import { Icon } from "../ui/icons";
import { Orb } from "../ui/motion";
import { caddyLabel } from "../core/settings";
import { barShows, whyText } from "../core/listen";
import { Button, Small, T, useLook } from "../ui/kit";

// NHR: always on show while the microphone is open, so nobody nearby is listened to without a sign
export function MicBar({ onTeach }: { onTeach: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { phase, line } = useVoiceStatus();
  const waiting = useSignal(hub.waiting);
  const talking = useSignal(app.talking);
  const words = useSignal(hub.words);
  const { p, scale } = useLook();
  // NHR: this bar is always on show, so large text grows a little less here and still fits on one line
  const fit = 15 * Math.min(1, 1.08 / scale);
  const v = app.settings.voice;
  const name = caddyLabel(app.settings);
  const call = `Hey ${app.settings.caddyName}`;
  const ms = app.settings.lang === "ms";
  const set = (x: Partial<typeof v>) => void app.update((s) => ({ voice: { ...s.voice, ...x } }));
  // NHR: whoever starts the caddy talking, one tap anywhere on this bar makes it stop
  if (talking) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={ms ? "Berhenti bercakap" : "Stop talking"} onPress={() => (app.haptic(), app.stopSpeaking())} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 6, paddingRight: 4, marginHorizontal: 10, marginBottom: 6, minHeight: 48, borderRadius: 24, backgroundColor: p.surface2, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 40, alignItems: "center" }}><Orb phase="speaking" size={28} /></View>
        <T size={15} numberOfLines={1} style={{ flex: 1 }}>{app.saying()}</T>
        <View style={{ minHeight: 40, minWidth: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: p.danger }}>
          <T size={15} weight="700" color={p.dark ? "#1a0503" : "#ffffff"}>{ms ? "Henti" : "Stop"}</T>
        </View>
      </Pressable>
    );
  }
  // NHR: a copy without ears, such as the one in the browser, has no microphone to show or to mend
  if (!barShows(!!app.mic, talking)) return null;
  if (!hub.live && !v.handsFree) {
    // NHR: off, the bar stays where it is, so there is one place to look for the microphone on every page
    if (v.wakeAsked) return (
      <Pressable accessibilityRole="button" accessibilityLabel={`Talk to ${app.settings.caddyName}`} onPress={() => (v.stayOn ? hub.setLive(true) : hub.setOpen(true))} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 6, marginHorizontal: 10, marginBottom: 6, minHeight: 48, borderRadius: 24, backgroundColor: p.surface2, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 40, alignItems: "center" }}><Icon name="mic" size={20} color={p.accent} width={2.4} /></View>
        <T size={fit} muted numberOfLines={1} style={{ flex: 1 }}>{ms ? `Ketik untuk bercakap dengan ${name}` : `Tap to talk to ${name}`}</T>
      </Pressable>
    );
    return (
      <View style={{ marginHorizontal: 10, marginBottom: 8, paddingLeft: 16, paddingRight: 6, paddingVertical: 4, borderRadius: 28, backgroundColor: p.surface2, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flex: 1 }}><T weight="700" size={15}>{ms ? `Jawab bila saya kata "${call}"` : `Answer when I say "${call}"`}</T><Small>{ms ? "Mikrofon hidup semasa aplikasi dibuka" : "Microphone on while the app is open"}</Small></View>
        <Button kind="ghost" title={ms ? "Tidak" : "No"} label={ms ? "Tidak" : "Not now"} onPress={() => set({ wakeAsked: true })} />
        <Button title={ms ? "Hidupkan" : "Turn on"} onPress={() => { set({ handsFree: true, wakeAsked: true }); onTeach(); }} />
      </View>
    );
  }
  const open = waiting === "waiting" || waiting === "called";
  const word = hub.live
    ? phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "speaking" ? name : ms ? "Mikrofon hidup" : "Microphone on"
    : waiting === "called" ? (ms ? "Ya, saya dengar" : "Yes, listening") : open ? (ms ? `Kata "${call}"` : `Say "${call}"`) : waiting === "off" ? (ms ? "Sebentar" : "One moment") : ms ? "Suara tidak berfungsi" : "Voice is not working";
  // NHR: the words are shown while they are being said, so the golfer sees at once that they got through
  const text = words && phase !== "thinking" ? `"${words}"` : hub.live ? line || (ms ? "Tanya apa-apa, atau minta apa-apa." : "Ask me anything.") : open ? (ms ? 'kemudian "berapa jauh?"' : 'then "how far?"') : waiting === "off" ? (ms ? "Saya sedang buka telinga saya." : "I'm opening my ears.") : whyText(waiting);
  // NHR: Off ends the talk first; while only waiting, it switches the waiting off as well
  const off = () => {
    if (hub.live) return hub.setLive(false);
    set({ handsFree: false });
    app.flash(ms ? "Dimatikan. Hidupkan semula di Saya, Suara." : "Off. Turn it on again in Me, under Voice.");
  };
  // NHR: one line: what was heard, what is being done, or what can be said now. In the demo that is the question of the scene
  const tip = app.tour !== null ? SCENES[app.tour]!.ask : undefined;
  const idle = !words && phase !== "thinking" && (hub.live ? !line : open && waiting !== "called");
  const one = idle && tip ? (ms ? `Cuba: "${hub.live ? "" : `${call}, `}${tip}"` : `Try "${hub.live ? "" : `${call}, `}${tip}"`) : hub.live ? (phase === "thinking" ? `${word}...` : text) : waiting === "called" ? word : open ? word : `${word}. ${text}`;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 6, paddingRight: 4, marginHorizontal: 10, marginBottom: 6, borderRadius: 24, overflow: "hidden", backgroundColor: p.surface2 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={hub.live ? `${word}. ${text} Open the conversation.` : `${word}. ${text} Tap to talk.`} onPress={() => (hub.live ? hub.setOpen(true) : hub.setLive(true))} style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 40, alignItems: "center" }}><Orb phase={hub.live ? (phase === "idle" ? "listening" : phase) : waiting === "called" ? "listening" : "idle"} size={28} /></View>
        <T size={fit} muted={idle} numberOfLines={!hub.live && !open ? 2 : 1} style={{ flex: 1 }}>{one}</T>
      </Pressable>
      {/* NHR: the restart is offered here only when something is wrong; it is always at the top of the conversation, and "restart" can be said */}
      {!hub.live && !open ? (
        <Pressable accessibilityRole="button" accessibilityLabel={ms ? `Mula semula ${name}` : `Restart ${name}`} onPress={() => (app.haptic(), hub.wake("Restart"))} style={{ minHeight: 48, minWidth: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: p.surface }}>
          <Icon name="refresh" size={22} color={p.ink} />
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={hub.live ? "Turn the microphone off" : `Stop waiting for ${name}`} onPress={off} style={{ minHeight: 48, minWidth: 56, borderRadius: 24, alignItems: "center", justifyContent: "center" }}>
        <T size={15} weight="600" muted>{ms ? "Mati" : "Off"}</T>
      </Pressable>
    </View>
  );
}
