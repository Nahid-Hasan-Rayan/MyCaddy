// NHR - Nahid Hasan Rayan
// MicBar.tsx: shows that the microphone is on, what was heard and what was said, with one tap to switch it off
import React from "react";
import { Pressable, View } from "react-native";
import { useApp } from "../state";
import { useVoiceHub, useVoiceStatus } from "../voiceHub";
import { Icon } from "../ui/icons";
import { T, useLook } from "../ui/kit";

// NHR: always on show while the microphone is on, so nobody nearby is listened to without a sign
export function MicBar() {
  const app = useApp();
  const hub = useVoiceHub();
  const { phase, line } = useVoiceStatus();
  const { p } = useLook();
  if (!hub.live) return null;
  const ms = app.settings.lang === "ms";
  const word = phase === "listening" ? (ms ? "Mikrofon hidup" : "Microphone on") : phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "speaking" ? app.settings.caddyName : ms ? "Mikrofon hidup" : "Microphone on";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: p.surface2 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${word}. ${line} Open the conversation.`} onPress={() => hub.setOpen(true)} style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: phase === "listening" ? p.accent : p.surface }}>
          <Icon name={phase === "speaking" ? "sound" : "mic"} size={18} color={phase === "listening" ? p.onAccent : p.ink} width={2.3} />
        </View>
        <View style={{ flex: 1 }}>
          <T size={14} weight="700">{word}</T>
          <T size={15} numberOfLines={2}>{line || (ms ? `Tanya apa-apa, atau panggil "${app.settings.caddyName}".` : `Ask anything, or say "${app.settings.caddyName}".`)}</T>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Turn the microphone off" onPress={() => hub.setLive(false)} style={{ minHeight: 48, minWidth: 64, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: p.surface }}>
        <T size={15} weight="700">{ms ? "Mati" : "Off"}</T>
      </Pressable>
    </View>
  );
}
