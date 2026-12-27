// NHR - Nahid Hasan Rayan
// Chat.tsx: the conversation on screen: everything that was said, newest at the bottom, with only what is needed around it
import React, { memo, useMemo, useState } from "react";
import { FlatList, Linking, Modal, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../state";
import { useSignal } from "../live";
import { useVoiceHub, type VoicePhase } from "../voiceHub";
import { clock, longDay } from "../core/dates";
import { LEFT_OUT } from "../core/memory";
import { thread, type Said } from "../core/thread";
import { voiceHelp } from "../core/dialog";
import { Orb } from "../ui/motion";
import { useOnTop } from "../ui/onTop";
import { useSpokenList } from "../ui/spokenScroll";
import { Button, IconButton, KeyboardRoom, Small, T, Toast, useField, useLook } from "../ui/kit";

const Bubble = memo(function Bubble({ x, ms }: { x: Said; ms: boolean }) {
  const { p } = useLook();
  const me = x.who === "me", hidden = x.text === LEFT_OUT;
  return (
    <View>
      {x.day ? <T size={12} weight="600" muted center style={{ marginTop: 18, marginBottom: 8 }}>{longDay(x.ts, ms)}</T> : null}
      <View style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "86%", marginTop: me ? 14 : 5 }}>
        <View style={{ paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: me ? 6 : 20, borderBottomLeftRadius: me ? 20 : 6, backgroundColor: me ? p.accent : p.surface }}>
          <T size={16.5} color={me ? p.onAccent : undefined}>{hidden && ms ? "Kata-kata peribadi, tidak ditulis" : x.text}</T>
        </View>
        {me ? <T size={11} muted style={{ alignSelf: "flex-end", marginTop: 3, marginRight: 4 }}>{clock(x.ts)}</T> : null}
      </View>
    </View>
  );
});

// NHR: chat; retry opens the microphone again
export function Chat({ phase, heard, why, cannot, speaker, help, setHelp, retry, openLog }: { phase: VoicePhase; heard: string; why: string; cannot: string; speaker: string; help: boolean; setHelp: (on: boolean) => void; retry: () => void; openLog: () => void }) {
  const app = useApp();
  const hub = useVoiceHub();
  const { p } = useLook();
  const field = useField();
  const { top, bottom } = useSafeAreaInsets();
  const s = app.settings, ms = s.lang === "ms";
  const memory = useSignal(app.learned);
  useSignal(app.lines);
  const talking = useSignal(app.talking);
  const [typed, setTyped] = useState("");
  const up = useOnTop(hub.open);
  const spoken = useSpokenList<Said>(up);
  const last = app.outbox.transcript.length;
  const all = useMemo(() => (up ? thread(s.memory ? memory.journal : [], app.outbox.transcript) : []), [memory.journal, last, up, s.memory]);
  const close = () => hub.setOpen(false);
  const send = (t = typed.trim()) => {
    setTyped("");
    if (t) hub.openWith(t, true);
  };
  const title = talking || phase === "speaking" ? (ms ? "Bercakap" : "Speaking") : phase === "listening" ? (ms ? "Mendengar" : "Listening") : phase === "thinking" ? (ms ? "Berfikir" : "Thinking") : phase === "unavailable" ? (ms ? "Taip sahaja" : "Type instead") : s.caddyName;
  const busy = talking || phase === "speaking";
  const chips = ms ? ["Berapa jauh?", "Kayu apa?", "Skor saya"] : ["How far?", "What club?", "My score"];
  return (
    <Modal visible={up} animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: top }}>
        <KeyboardRoom>
          <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 8, paddingVertical: 10, gap: 14, borderBottomWidth: 1, borderBottomColor: p.line }}>
            <Pressable accessibilityRole="button" accessibilityLabel={phase === "listening" ? title : "Listen again"} onPress={retry} style={{ width: 56, height: 56, alignItems: "center", justifyContent: "center" }}><Orb phase={busy ? "speaking" : phase} size={42} /></Pressable>
            <View style={{ flex: 1 }}>
              <T size={19} weight="800" tight>{title}</T>
              <Small>{why || (speaker || (s.online.answers ? (ms ? "Jawapan dalam talian dihidupkan" : "Online answers are on") : ms ? "Kekal di telefon ini" : "Stays on this phone"))}</Small>
            </View>
            <IconButton name="refresh" label={ms ? `Mula semula ${s.caddyName}` : `Restart ${s.caddyName}`} onPress={() => hub.wake("Restart")} />
            <IconButton name="close" label="Hide the conversation" onPress={close} />
          </View>
          <FlatList {...spoken} inverted data={all} keyExtractor={(x, i) => `${x.ts}${x.who}${all.length - i}`} renderItem={({ item }) => <Bubble x={item} ms={ms} />} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }} initialNumToRender={14} maxToRenderPerBatch={12} windowSize={7} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            ListHeaderComponent={heard ? <View style={{ alignSelf: "flex-end", maxWidth: "86%", marginTop: 14, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: 6, borderWidth: 1.5, borderColor: p.accent }}><T size={16.5}>{heard}</T></View> : null}
            ListEmptyComponent={<View style={{ transform: [{ scaleY: -1 }], alignItems: "center", paddingVertical: 60, paddingHorizontal: 30 }}><T center weight="700" size={19}>{ms ? "Tanya apa-apa" : "Ask me anything"}</T><T center muted style={{ marginTop: 6 }}>{ms ? "Jarak, kayu, skor atau Peraturan. Saya ingat perbualan kita sehingga anda memadamnya." : "Distances, clubs, your score or the Rules. I remember what we said until you delete it."}</T></View>} />
          <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10 + bottom, gap: 8 }}>
            {cannot === "no_offline_pack" && app.mic?.getPack ? <Button title={ms ? "Muat turun pertuturan luar talian" : "Download offline speech"} onPress={() => void app.mic!.getPack!(s.lang).then((ok) => app.flash(ok ? (ms ? "Ikut arahan telefon, kemudian ketik mikrofon semula." : "Follow the phone's download message, then tap the microphone again.") : ms ? "Telefon ini tidak boleh memuat turunnya dari sini." : "This phone cannot download it from here."))} /> : null}
            {cannot === "no_permission" ? <Button title={ms ? "Buka tetapan telefon" : "Open phone settings"} onPress={() => void Linking.openSettings()} /> : null}
            {ms && app.mic?.mixed?.() && app.mic.getPack ? <Button kind="alt" title="Muat turun pendengaran Bahasa Melayu" onPress={() => void app.mic!.getPack!("ms")} /> : null}
            {help ? <View style={{ padding: 14, borderRadius: 18, backgroundColor: p.surface }}>{voiceHelp(s.lang, s.caddyName).map((h, i) => <Small key={i}>{h}</Small>)}</View> : null}
            {busy ? <Button style={{ minHeight: 60 }} title={ms ? "Berhenti bercakap" : "Stop talking"} onPress={() => (app.haptic(), app.stopSpeaking())} /> : (
              <View style={{ flexDirection: "row", gap: 8 }}>
                {chips.map((c) => <Pressable key={c} accessibilityRole="button" accessibilityLabel={c} onPress={() => send(c)} style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? p.line : p.surface2 })}><T size={14} weight="600" numberOfLines={1}>{c}</T></Pressable>)}
              </View>
            )}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <TextInput accessibilityLabel="Type to the caddy" placeholder={ms ? "Taip di sini" : "Type here"} placeholderTextColor={field.placeholderTextColor} value={typed} onChangeText={setTyped} onSubmitEditing={() => send()} style={[field.style, { flex: 1, borderRadius: 26 }]} />
              <IconButton tone="filled" name="send" label="Send" disabled={!typed.trim()} onPress={() => send()} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "center", gap: 22 }}>
              <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setHelp(!help)}><T size={13} weight="600" color={p.accent}>{ms ? "Apa boleh saya kata?" : "What can I say?"}</T></Pressable>
              <Pressable accessibilityRole="button" hitSlop={12} onPress={openLog}><T size={13} weight="600" color={p.accent}>{ms ? "Cari atau padam" : "Search or delete"}</T></Pressable>
              {hub.live ? <Pressable accessibilityRole="button" accessibilityLabel="Turn the microphone off" hitSlop={12} onPress={() => { hub.setLive(false); close(); }}><T size={13} weight="600" color={p.accent}>{ms ? "Mik mati" : "Mic off"}</T></Pressable> : null}
            </View>
          </View>
        </KeyboardRoom>
        <Toast bottom={150 + bottom} />
      </View>
    </Modal>
  );
}
